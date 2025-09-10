package com.example.auth_service.service;

import com.example.auth_service.client.TerminalServiceClient;
import com.example.auth_service.controller.ProfileController.UserStatisticsDto;
import com.example.auth_service.dto.PasswordChangeRequest;
import com.example.auth_service.dto.TerminalDto;
import com.example.auth_service.dto.UserProfileDto;
import com.example.auth_service.exception.AuthException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProfileService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final TerminalServiceClient terminalServiceClient;

    @Value("${keycloak.server-url}")
    private String keycloakServerUrl;

    @Value("${keycloak.realm}")
    private String realm;

    @Value("${keycloak.admin.client-id}")
    private String adminClientId;

    @Value("${keycloak.admin.client-secret}")
    private String adminClientSecret;

    @Value("${keycloak.admin.username}")
    private String adminUsername;

    @Value("${keycloak.admin.password}")
    private String adminPassword;

    private String adminToken;
    private Instant tokenExpiry;

    @Value("${app.upload.path:uploads/profile-pictures/}")
    private String uploadDir;

    // ============ GESTION DES PROFILS AVEC TERMINAL ============

    public UserProfileDto getCurrentUserProfile() {
        try {
            String userId = getCurrentUserId();
            try {
                UserProfileDto profile = getUserProfileWithUserToken(userId);
                enrichUserWithTerminalInfo(profile);
                return profile;
            } catch (Exception e) {
                log.warn("Failed to get profile with user token, trying admin token: {}", e.getMessage());
                UserProfileDto profile = getUserById(userId);
                enrichUserWithTerminalInfo(profile);
                return profile;
            }
        } catch (Exception e) {
            log.error("Error getting current user profile", e);
            throw new AuthException("Failed to get user profile: " + e.getMessage());
        }
    }

    public UserProfileDto getUserById(String userId) {
        try {
            if (userId == null || userId.trim().isEmpty()) {
                throw new AuthException("Invalid user ID");
            }

            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);
            headers.setAccept(Collections.singletonList(MediaType.APPLICATION_JSON));

            HttpEntity<Void> request = new HttpEntity<>(headers);
            ResponseEntity<JsonNode> response = restTemplate.exchange(url, HttpMethod.GET, request, JsonNode.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                JsonNode user = response.getBody();
                if (user == null) {
                    throw new AuthException("User not found: Empty response from Keycloak");
                }
                UserProfileDto userProfile = convertToDto(user);
                enrichUserWithTerminalInfo(userProfile);
                return userProfile;
            } else {
                throw new AuthException("Failed to fetch user: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            if (e.getStatusCode() == HttpStatus.NOT_FOUND) {
                throw new AuthException("User not found with ID: " + userId);
            }
            throw new AuthException("Failed to fetch user: " + e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error fetching user with ID: {}", userId, e);
            throw new AuthException("Failed to fetch user: " + e.getMessage());
        }
    }

    private void enrichUserWithTerminalInfo(UserProfileDto userProfile) {
        try {
            if (userProfile.getAssignedTerminalId() != null) {
                log.debug("Enriching user {} with terminal {}", userProfile.getId(), userProfile.getAssignedTerminalId());

                TerminalDto assignedTerminal = terminalServiceClient.getTerminalById(userProfile.getAssignedTerminalId());

                if (assignedTerminal != null) {
                    userProfile.setAssignedTerminalCode(assignedTerminal.getCode());
                    userProfile.setAssignedTerminalName(assignedTerminal.getDesignation());
                    userProfile.setPortId(assignedTerminal.getPortId());
                    userProfile.setPortCode(assignedTerminal.getPortCode());
                    userProfile.setPortName(assignedTerminal.getPortDesignation());

                    if (userProfile.getRole() == UserProfileDto.Role.OPERATOR && assignedTerminal.getPortId() != null) {
                        List<TerminalDto> accessibleTerminals = terminalServiceClient.getTerminalsByPortId(assignedTerminal.getPortId());
                        userProfile.setAccessibleTerminals(accessibleTerminals);
                        log.debug("User {} can access {} terminals in port {}", userProfile.getId(), accessibleTerminals.size(), assignedTerminal.getPortId());
                    }
                } else {
                    log.warn("Terminal {} not found for user {}", userProfile.getAssignedTerminalId(), userProfile.getId());
                }
            }
        } catch (Exception e) {
            log.error("Error enriching user {} with terminal info: {}", userProfile.getId(), e.getMessage());
        }
    }

    public UserProfileDto updateUserTerminalAssignment(String userId, Long terminalId, String updatedBy) {
        try {
            log.info("Updating terminal assignment for user {} to terminal {}", userId, terminalId);

            if (terminalId != null && !terminalServiceClient.terminalExists(terminalId)) {
                throw new AuthException("Terminal not found: " + terminalId);
            }

            UserProfileDto currentUser = getUserById(userId);

            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            Map<String, Object> userUpdate = buildCompleteUserUpdateWithTerminal(currentUser, terminalId);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("Terminal assignment updated successfully for user: {}", userId);
                syncUserPortAttribute(userId, terminalId);
                Thread.sleep(1000);
                return getUserById(userId);
            } else {
                throw new AuthException("Failed to update terminal assignment: HTTP " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Error updating terminal assignment for user {}: {}", userId, e.getMessage());
            throw new AuthException("Failed to update terminal assignment: " + e.getMessage());
        }
    }

    public UserProfileDto switchTerminal(Long newTerminalId) {
        try {
            String userId = getCurrentUserId();
            UserProfileDto currentUser = getCurrentUserProfile();

            if (currentUser.getRole() != UserProfileDto.Role.OPERATOR) {
                throw new AuthException("Only operators can switch terminals");
            }

            TerminalDto newTerminal = terminalServiceClient.getTerminalById(newTerminalId);
            if (newTerminal == null) {
                throw new AuthException("Terminal not found: " + newTerminalId);
            }

            if (currentUser.getPortId() == null || !currentUser.getPortId().equals(newTerminal.getPortId())) {
                throw new AuthException("Can only switch to terminals in the same port. Current port: " + currentUser.getPortId() + ", Target terminal port: " + newTerminal.getPortId());
            }

            log.info("User {} switching from terminal {} to terminal {} in port {}", userId, currentUser.getAssignedTerminalId(), newTerminalId, currentUser.getPortId());
            return updateUserTerminalAssignment(userId, newTerminalId, userId);

        } catch (Exception e) {
            log.error("Error switching terminal for user {}: {}", getCurrentUserId(), e.getMessage());
            throw new AuthException("Failed to switch terminal: " + e.getMessage());
        }
    }

    private void syncUserPortAttribute(String userId, Long terminalId) {
        try {
            if (terminalId == null) {
                log.debug("Clearing port attribute for user {}", userId);
                updateUserPortAttribute(userId, null);
                return;
            }

            var terminal = terminalServiceClient.getTerminalById(terminalId);
            if (terminal != null && terminal.getPortId() != null) {
                log.debug("Syncing port attribute for user {} to port {}", userId, terminal.getPortId());
                updateUserPortAttribute(userId, terminal.getPortId());
            } else {
                log.warn("Terminal {} not found or has no port", terminalId);
            }

        } catch (Exception e) {
            log.error("Error syncing port attribute for user {}: {}", userId, e.getMessage());
        }
    }

    private void updateUserPortAttribute(String userId, Long portId) {
        try {
            UserProfileDto currentUser = getUserById(userId);

            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            Map<String, Object> userUpdate = buildUserUpdateWithPortId(currentUser, portId);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.debug("Port attribute updated successfully for user: {}", userId);
            } else {
                log.error("Failed to update port attribute: HTTP {}", response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Error updating port attribute for user {}: {}", userId, e.getMessage());
        }
    }

    private Map<String, Object> buildUserUpdateWithPortId(UserProfileDto currentUser, Long portId) {
        Map<String, Object> userUpdate = new HashMap<>();
        userUpdate.put("id", currentUser.getId());
        userUpdate.put("username", currentUser.getUsername());
        userUpdate.put("firstName", currentUser.getFirstName());
        userUpdate.put("lastName", currentUser.getLastName());
        userUpdate.put("email", currentUser.getEmail());
        userUpdate.put("enabled", currentUser.getEnabled());
        userUpdate.put("emailVerified", true);

        Map<String, List<String>> attributes = new HashMap<>();

        if (currentUser.getPhoneNumber() != null && !currentUser.getPhoneNumber().trim().isEmpty()) {
            attributes.put("phoneNumber", Collections.singletonList(currentUser.getPhoneNumber()));
        }
        if (currentUser.getRole() != null) {
            attributes.put("role", Collections.singletonList(currentUser.getRole().name()));
        }
        if (currentUser.getAssignedTerminalId() != null) {
            attributes.put("assigned_terminal_id", Collections.singletonList(currentUser.getAssignedTerminalId().toString()));
        }
        if (currentUser.getProfilePictureUrl() != null) {
            attributes.put("profile_picture_url", Collections.singletonList(currentUser.getProfilePictureUrl()));
        }
        if (currentUser.getProfilePictureFilename() != null) {
            attributes.put("profile_picture_filename", Collections.singletonList(currentUser.getProfilePictureFilename()));
        }
        if (portId != null) {
            attributes.put("assigned_port_id", Collections.singletonList(portId.toString()));
        }

        userUpdate.put("attributes", attributes);
        return userUpdate;
    }

    private Map<String, Object> buildCompleteUserUpdateWithTerminal(UserProfileDto currentUser, Long terminalId) {
        Map<String, Object> userUpdate = new HashMap<>();
        userUpdate.put("id", currentUser.getId());
        userUpdate.put("username", currentUser.getUsername());
        userUpdate.put("firstName", currentUser.getFirstName());
        userUpdate.put("lastName", currentUser.getLastName());
        userUpdate.put("email", currentUser.getEmail());
        userUpdate.put("enabled", currentUser.getEnabled());
        userUpdate.put("emailVerified", true);

        Map<String, List<String>> attributes = new HashMap<>();

        if (currentUser.getPhoneNumber() != null && !currentUser.getPhoneNumber().trim().isEmpty()) {
            attributes.put("phoneNumber", Collections.singletonList(currentUser.getPhoneNumber()));
        }
        if (currentUser.getRole() != null) {
            attributes.put("role", Collections.singletonList(currentUser.getRole().name()));
        }
        if (terminalId != null) {
            attributes.put("assigned_terminal_id", Collections.singletonList(terminalId.toString()));
        }
        if (currentUser.getProfilePictureUrl() != null) {
            attributes.put("profile_picture_url", Collections.singletonList(currentUser.getProfilePictureUrl()));
        }
        if (currentUser.getProfilePictureFilename() != null) {
            attributes.put("profile_picture_filename", Collections.singletonList(currentUser.getProfilePictureFilename()));
        }

        userUpdate.put("attributes", attributes);
        return userUpdate;
    }

    private UserProfileDto convertToDto(JsonNode user) {
        UserProfileDto dto = new UserProfileDto();
        dto.setId(user.get("id").asText());
        dto.setUsername(user.get("username").asText());
        dto.setEmail(user.has("email") ? user.get("email").asText() : null);
        dto.setFirstName(user.has("firstName") ? user.get("firstName").asText() : null);
        dto.setLastName(user.has("lastName") ? user.get("lastName").asText() : null);
        dto.setEnabled(user.get("enabled").asBoolean());

        if (user.has("attributes")) {
            JsonNode attributes = user.get("attributes");

            extractAttributeValue(attributes, "phoneNumber").ifPresent(dto::setPhoneNumber);
            extractAttributeValue(attributes, "profile_picture_url").ifPresent(dto::setProfilePictureUrl);
            extractAttributeValue(attributes, "profile_picture_filename").ifPresent(dto::setProfilePictureFilename);
            extractAttributeValue(attributes, "assigned_terminal_id").ifPresent(terminalIdStr -> {
                try {
                    if (!terminalIdStr.trim().isEmpty()) {
                        dto.setAssignedTerminalId(Long.parseLong(terminalIdStr.trim()));
                    }
                } catch (NumberFormatException e) {
                    log.warn("Invalid terminal ID format for user {}: {}", dto.getId(), terminalIdStr);
                }
            });
            extractAttributeValue(attributes, "assigned_port_id").ifPresent(portIdStr -> {
                try {
                    if (!portIdStr.trim().isEmpty()) {
                        dto.setAssignedPortId(Long.parseLong(portIdStr.trim()));
                    }
                } catch (NumberFormatException e) {
                    log.warn("Invalid port ID format for user {}: {}", dto.getId(), portIdStr);
                }
            });
            extractAttributeValue(attributes, "role").ifPresent(roleStr -> {
                try {
                    dto.setRole(UserProfileDto.Role.valueOf(roleStr));
                } catch (IllegalArgumentException e) {
                    dto.setRole(UserProfileDto.Role.OPERATOR);
                }
            });
        } else {
            dto.setRole(UserProfileDto.Role.OPERATOR);
        }

        if (user.has("createdTimestamp")) {
            dto.setCreatedAt(LocalDateTime.ofInstant(
                    Instant.ofEpochMilli(user.get("createdTimestamp").asLong()),
                    ZoneId.systemDefault()
            ));
        }

        dto.setUpdatedAt(LocalDateTime.now());
        return dto;
    }

    private UserProfileDto getUserProfileWithUserToken(String userId) {
        try {
            String userToken = getCurrentUserToken();
            String url = String.format("%s/realms/%s/account", keycloakServerUrl, realm);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(userToken);
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<Void> request = new HttpEntity<>(headers);
            ResponseEntity<JsonNode> response = restTemplate.exchange(url, HttpMethod.GET, request, JsonNode.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                JsonNode user = response.getBody();
                if (user == null) {
                    throw new AuthException("Empty response from Keycloak Account API");
                }
                return convertAccountApiToDto(user, userId);
            } else {
                throw new AuthException("Failed to get user profile: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error getting user profile with user token for user: {}, Status: {}, Body: {}", userId, e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("Failed to get user profile: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error getting user profile with user token for user: {}", userId, e);
            throw new AuthException("Failed to get user profile: " + e.getMessage());
        }
    }

    private UserProfileDto convertAccountApiToDto(JsonNode accountData, String userId) {
        UserProfileDto dto = new UserProfileDto();
        dto.setId(userId);
        dto.setUsername(accountData.has("username") ? accountData.get("username").asText() : null);
        dto.setEmail(accountData.has("email") ? accountData.get("email").asText() : null);
        dto.setFirstName(accountData.has("firstName") ? accountData.get("firstName").asText() : null);
        dto.setLastName(accountData.has("lastName") ? accountData.get("lastName").asText() : null);
        dto.setEnabled(true);

        if (accountData.has("attributes")) {
            JsonNode attributes = accountData.get("attributes");
            extractAttributeValue(attributes, "phoneNumber").ifPresent(dto::setPhoneNumber);
            extractAttributeValue(attributes, "profile_picture_url").ifPresent(dto::setProfilePictureUrl);
            extractAttributeValue(attributes, "profile_picture_filename").ifPresent(dto::setProfilePictureFilename);
            extractAttributeValue(attributes, "assigned_terminal_id").ifPresent(terminalIdStr -> {
                try {
                    if (!terminalIdStr.trim().isEmpty()) {
                        dto.setAssignedTerminalId(Long.parseLong(terminalIdStr.trim()));
                    }
                } catch (NumberFormatException e) {
                    log.warn("Invalid terminal ID format for user {}: {}", dto.getId(), terminalIdStr);
                }
            });
            extractAttributeValue(attributes, "assigned_port_id").ifPresent(portIdStr -> {
                try {
                    if (!portIdStr.trim().isEmpty()) {
                        dto.setAssignedPortId(Long.parseLong(portIdStr.trim()));
                    }
                } catch (NumberFormatException e) {
                    log.warn("Invalid port ID format for user {}: {}", dto.getId(), portIdStr);
                }
            });
            extractAttributeValue(attributes, "role").ifPresent(roleStr -> {
                try {
                    dto.setRole(UserProfileDto.Role.valueOf(roleStr));
                } catch (IllegalArgumentException e) {
                    dto.setRole(UserProfileDto.Role.OPERATOR);
                }
            });
        } else {
            dto.setRole(UserProfileDto.Role.OPERATOR);
        }

        if (accountData.has("createdTimestamp")) {
            dto.setCreatedAt(LocalDateTime.ofInstant(
                    Instant.ofEpochMilli(accountData.get("createdTimestamp").asLong()),
                    ZoneId.systemDefault()
            ));
        } else {
            dto.setCreatedAt(LocalDateTime.now());
        }

        dto.setUpdatedAt(LocalDateTime.now());
        return dto;
    }

    private Optional<String> extractAttributeValue(JsonNode attributes, String attributeName) {
        if (attributes.has(attributeName)) {
            JsonNode attribute = attributes.get(attributeName);
            if (attribute.isArray() && attribute.size() > 0) {
                return Optional.of(attribute.get(0).asText());
            } else if (attribute.isTextual()) {
                return Optional.of(attribute.asText());
            }
        }
        return Optional.empty();
    }

    // ============ GESTION DES PHOTOS DE PROFIL ============

    public String updateProfilePicture(MultipartFile file) {
        try {
            validateProfilePictureFile(file);
            String userId = getCurrentUserId();

            log.info("Updating profile picture for user: {}", userId);

            deleteOldProfilePicture(userId);

            String fileName = saveProfilePictureFile(file, userId);
            updateUserProfilePictureReferenceWithVerification(userId, fileName);

            log.info("Profile picture updated and verified successfully for user: {}", userId);
            return String.format("/api/profile-pictures/%s", fileName);

        } catch (Exception e) {
            log.error("Error updating profile picture", e);
            throw new AuthException("Failed to update profile picture: " + e.getMessage());
        }
    }

    private void validateProfilePictureFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AuthException("No file provided");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new AuthException("Invalid file type. Supported formats: JPEG, PNG, GIF, WebP");
        }

        long maxSize = 10 * 1024 * 1024; // 10MB
        if (file.getSize() > maxSize) {
            throw new AuthException("File size must be less than 10MB");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || originalFilename.trim().isEmpty()) {
            throw new AuthException("Invalid file name");
        }
    }

    private String saveProfilePictureFile(MultipartFile file, String userId) throws IOException {
        try {
            Path uploadPath = createUploadDirectory();
            String fileName = generateSecureFileName(file, userId);
            Path filePath = uploadPath.resolve(fileName);

            log.info("Attempting to save file: {}", filePath.toAbsolutePath());
            log.info("File input stream available: {}", file.getInputStream().available());

            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            if (Files.exists(filePath)) {
                long savedSize = Files.size(filePath);
                log.info("Profile picture file saved: {} (size: {} bytes)", fileName, savedSize);
            } else {
                log.error("File was not saved: {}", filePath.toAbsolutePath());
                throw new IOException("File was not saved to disk");
            }

            return fileName;
        } catch (IOException e) {
            log.error("Error saving profile picture file for user: {}, Path: {}", userId, uploadDir, e);
            throw new IOException("Failed to save profile picture file: " + e.getMessage(), e);
        }
    }

    private Path createUploadDirectory() throws IOException {
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
            log.info("Created upload directory: {}", uploadPath.toAbsolutePath());
        }
        log.info("Upload directory: {}, Exists: {}, Writable: {}", uploadPath.toAbsolutePath(), Files.exists(uploadPath), Files.isWritable(uploadPath));
        return uploadPath;
    }

    private String generateSecureFileName(MultipartFile file, String userId) {
        String originalFilename = file.getOriginalFilename();
        String extension = getFileExtension(originalFilename);
        String uniqueId = UUID.randomUUID().toString();
        long timestamp = System.currentTimeMillis();

        return String.format("%s_%s_%d%s", userId, uniqueId, timestamp, extension);
    }

    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains(".")) {
            return ".jpg";
        }
        return filename.substring(filename.lastIndexOf(".")).toLowerCase();
    }

    private void deleteOldProfilePicture(String userId) {
        try {
            UserProfileDto currentUser = getUserById(userId);
            String oldFileName = extractFileNameFromUser(currentUser);

            if (oldFileName != null && !oldFileName.trim().isEmpty()) {
                deleteProfilePictureFile(oldFileName);
            }
        } catch (Exception e) {
            log.warn("Failed to delete old profile picture for user: {}", userId, e);
        }
    }

    private String extractFileNameFromUser(UserProfileDto user) {
        if (user.getProfilePictureUrl() != null) {
            String url = user.getProfilePictureUrl();
            if (url.startsWith("/api/profile-pictures/")) {
                return url.substring("/api/profile-pictures/".length());
            }
            return url; // Handle case where URL is just the file name (for backward compatibility)
        }
        return null;
    }

    private String updateUserProfilePictureReferenceWithVerification(String userId, String fileName) {
        try {
            log.info("=== UPDATING PROFILE PICTURE REFERENCE WITH VERIFICATION ===");
            log.info("User ID: {}, File name: {}", userId, fileName);

            String adminToken = getAdminToken();
            UserProfileDto currentUser = getUserById(userId);

            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);
            String fileUrl = String.format("/api/profile-pictures/%s", fileName);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(adminToken);

            Map<String, Object> userUpdate = buildCompleteUserUpdatePayload(currentUser, fileName, fileUrl);

            log.info("Sending update to Keycloak...");
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("✅ Update request successful, verifying...");

                Thread.sleep(2000);

                UserProfileDto updatedUser = getUserById(userId);

                if (updatedUser.getProfilePictureUrl() != null &&
                        updatedUser.getProfilePictureUrl().equals(fileUrl)) {
                    log.info("✅ VERIFIED SUCCESS! Profile picture reference saved: {}", fileUrl);
                    return fileName;
                } else {
                    log.error("❌ VERIFICATION FAILED! Expected: {}, Actual: {}", fileUrl, updatedUser.getProfilePictureUrl());
                    debugUserAttributesDetailed(userId);
                    deleteProfilePictureFile(fileName);
                    throw new AuthException("Verification failed: Profile picture reference was not saved in Keycloak");
                }
            } else {
                log.error("❌ Update request failed: HTTP {}", response.getStatusCode());
                deleteProfilePictureFile(fileName);
                throw new AuthException("Failed to update profile picture reference: HTTP " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("❌ Error updating profile picture reference", e);
            deleteProfilePictureFile(fileName);
            throw new AuthException("Failed to update profile picture reference: " + e.getMessage());
        }
    }

    private Map<String, Object> buildCompleteUserUpdatePayload(UserProfileDto currentUser, String fileName, String fileUrl) {
        Map<String, Object> userUpdate = new HashMap<>();
        userUpdate.put("id", currentUser.getId());
        userUpdate.put("username", currentUser.getUsername());
        userUpdate.put("firstName", currentUser.getFirstName());
        userUpdate.put("lastName", currentUser.getLastName());
        userUpdate.put("email", currentUser.getEmail());
        userUpdate.put("enabled", currentUser.getEnabled());
        userUpdate.put("emailVerified", true);

        Map<String, List<String>> attributes = new HashMap<>();

        String phoneNumber = currentUser.getPhoneNumber() != null && !currentUser.getPhoneNumber().trim().isEmpty() ?
                currentUser.getPhoneNumber() : "0000000000";
        attributes.put("phoneNumber", Collections.singletonList(phoneNumber));

        if (currentUser.getRole() != null) {
            attributes.put("role", Collections.singletonList(currentUser.getRole().name()));
        }
        if (currentUser.getAssignedTerminalId() != null) {
            attributes.put("assigned_terminal_id", Collections.singletonList(currentUser.getAssignedTerminalId().toString()));
        }
        if (currentUser.getAssignedPortId() != null) {
            attributes.put("assigned_port_id", Collections.singletonList(currentUser.getAssignedPortId().toString()));
        }

        attributes.put("profile_picture_url", Collections.singletonList(fileUrl));
        attributes.put("profile_picture_filename", Collections.singletonList(fileName));
        attributes.put("profile_picture_updated_at", Collections.singletonList(Instant.now().toString()));

        userUpdate.put("attributes", attributes);
        return userUpdate;
    }

    private void deleteProfilePictureFile(String fileName) {
        try {
            if (fileName != null && !fileName.trim().isEmpty() &&
                    !fileName.contains("..") && !fileName.contains("/") && !fileName.contains("\\")) {
                Path filePath = Paths.get(uploadDir, fileName);
                if (Files.exists(filePath)) {
                    Files.delete(filePath);
                    log.info("Profile picture file deleted: {}", fileName);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to delete profile picture file: {}", fileName, e);
        }
    }

    public String getProfilePicture() {
        try {
            UserProfileDto profile = getCurrentUserProfile();
            return profile.getProfilePictureUrl();
        } catch (Exception e) {
            log.error("Error getting profile picture", e);
            throw new AuthException("Failed to get profile picture: " + e.getMessage());
        }
    }

    public String getUserProfilePicture(String userId) {
        try {
            log.info("Fetching profile picture for user: {}", userId);
            UserProfileDto profile = getUserById(userId);
            String profilePicture = profile.getProfilePictureUrl();
            if (profilePicture == null || profilePicture.trim().isEmpty()) {
                log.info("No profile picture found for user: {}", userId);
                return null;
            }
            return profilePicture;
        } catch (Exception e) {
            log.error("Error getting profile picture for user {}: {}", userId, e.getMessage());
            throw new AuthException("Failed to get profile picture for user: " + e.getMessage());
        }
    }

    public String deleteProfilePicture() {
        try {
            String userId = getCurrentUserId();
            UserProfileDto currentUser = getUserById(userId);

            String fileName = extractFileNameFromUser(currentUser);
            if (fileName != null) {
                deleteProfilePictureFile(fileName);
            }

            deleteProfilePictureReference(userId);

            log.info("Profile picture deleted successfully for user: {}", userId);
            return "Profile picture deleted successfully";

        } catch (Exception e) {
            log.error("Error deleting profile picture", e);
            throw new AuthException("Failed to delete profile picture: " + e.getMessage());
        }
    }

    private void deleteProfilePictureReference(String userId) {
        try {
            String token = getAdminToken();
            UserProfileDto currentUser = getUserById(userId);

            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            Map<String, Object> userUpdate = new HashMap<>();
            userUpdate.put("id", userId);
            userUpdate.put("username", currentUser.getUsername());
            userUpdate.put("firstName", currentUser.getFirstName());
            userUpdate.put("lastName", currentUser.getLastName());
            userUpdate.put("email", currentUser.getEmail());
            userUpdate.put("enabled", currentUser.getEnabled());
            userUpdate.put("emailVerified", true);

            Map<String, List<String>> attributes = new HashMap<>();

            if (currentUser.getPhoneNumber() != null) {
                attributes.put("phoneNumber", Collections.singletonList(currentUser.getPhoneNumber()));
            }
            if (currentUser.getRole() != null) {
                attributes.put("role", Collections.singletonList(currentUser.getRole().name()));
            }
            if (currentUser.getAssignedTerminalId() != null) {
                attributes.put("assigned_terminal_id", Collections.singletonList(currentUser.getAssignedTerminalId().toString()));
            }
            if (currentUser.getAssignedPortId() != null) {
                attributes.put("assigned_port_id", Collections.singletonList(currentUser.getAssignedPortId().toString()));
            }

            userUpdate.put("attributes", attributes);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new AuthException("Failed to delete profile picture reference: HTTP " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Error deleting profile picture reference", e);
            throw new AuthException("Failed to delete profile picture reference: " + e.getMessage());
        }
    }

    public void changePassword(PasswordChangeRequest request) {
        try {
            String userId = getCurrentUserId();

            if (!validateCurrentPassword(request.getCurrentPassword())) {
                throw new AuthException("Current password is incorrect");
            }

            changePasswordWithAdminApi(userId, request.getNewPassword());

            log.info("Password changed successfully for user: {}", userId);
        } catch (Exception e) {
            log.error("Error changing password", e);
            throw new AuthException("Failed to change password: " + e.getMessage());
        }
    }

    private boolean validateCurrentPassword(String currentPassword) {
        try {
            Jwt jwt = (Jwt) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            String username = jwt.getClaimAsString("preferred_username");

            String url = String.format("%s/realms/%s/protocol/openid-connect/token", keycloakServerUrl, realm);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("grant_type", "password");
            formData.add("client_id", adminClientId);
            formData.add("username", username);
            formData.add("password", currentPassword);

            if (adminClientSecret != null && !adminClientSecret.trim().isEmpty()) {
                formData.add("client_secret", adminClientSecret);
            }

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(formData, headers);

            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, request, Map.class);
            return response.getStatusCode().is2xxSuccessful();

        } catch (Exception e) {
            log.debug("Current password validation failed", e);
            return false;
        }
    }

    private void changePasswordWithAdminApi(String userId, String newPassword) {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s/reset-password", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            Map<String, Object> passwordReset = new HashMap<>();
            passwordReset.put("type", "password");
            passwordReset.put("value", newPassword);
            passwordReset.put("temporary", false);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(passwordReset, headers);

            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new AuthException("Failed to change password: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error changing password with admin API, Status: {}, Body: {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("Failed to change password: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error changing password with admin API", e);
            throw new AuthException("Failed to change password: " + e.getMessage());
        }
    }

    public UserProfileDto updateUserProfileWithUserToken(String userId, UserProfileDto profileDto) {
        try {
            log.info("Updating user profile with user token for user: {}", userId);

            if (profileDto == null) {
                throw new AuthException("Profile data is required");
            }

            if (userId == null || userId.trim().isEmpty()) {
                throw new AuthException("User ID is required");
            }

            try {
                return updateProfileViaAccountAPI(profileDto);
            } catch (Exception e) {
                log.warn("Account API update failed, falling back to Admin API: {}", e.getMessage());
                return updateProfileViaAdminAPI(userId, profileDto);
            }

        } catch (Exception e) {
            log.error("Error updating user profile for user: {}", userId, e);
            throw new AuthException("Failed to update user profile: " + e.getMessage());
        }
    }

    private UserProfileDto updateProfileViaAccountAPI(UserProfileDto profileDto) {
        try {
            String userToken = getCurrentUserToken();
            String url = String.format("%s/realms/%s/account", keycloakServerUrl, realm);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(userToken);
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> accountUpdate = new HashMap<>();
            if (profileDto.getFirstName() != null) {
                accountUpdate.put("firstName", profileDto.getFirstName());
            }
            if (profileDto.getLastName() != null) {
                accountUpdate.put("lastName", profileDto.getLastName());
            }
            if (profileDto.getEmail() != null) {
                accountUpdate.put("email", profileDto.getEmail());
            }

            Map<String, String> attributes = new HashMap<>();
            if (profileDto.getPhoneNumber() != null) {
                attributes.put("phoneNumber", profileDto.getPhoneNumber());
            }
            if (profileDto.getRole() != null) {
                attributes.put("role", profileDto.getRole().name());
            }
            if (profileDto.getAssignedTerminalId() != null) {
                attributes.put("assigned_terminal_id", profileDto.getAssignedTerminalId().toString());
            }
            if (profileDto.getAssignedPortId() != null) {
                attributes.put("assigned_port_id", profileDto.getAssignedPortId().toString());
            }

            if (!attributes.isEmpty()) {
                accountUpdate.put("attributes", attributes);
            }

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(accountUpdate, headers);
            ResponseEntity<JsonNode> response = restTemplate.exchange(url, HttpMethod.POST, request, JsonNode.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("Profile updated successfully via Account API");
                return getCurrentUserProfile();
            } else {
                throw new AuthException("Account API update failed: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error updating profile via Account API, Status: {}, Body: {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("Account API update failed: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error updating profile via Account API", e);
            throw new AuthException("Account API update failed: " + e.getMessage());
        }
    }

    private UserProfileDto updateProfileViaAdminAPI(String userId, UserProfileDto profileDto) {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            UserProfileDto currentUser = getUserById(userId);

            Map<String, Object> userUpdate = new HashMap<>();
            userUpdate.put("id", userId);
            userUpdate.put("username", currentUser.getUsername());
            userUpdate.put("firstName", profileDto.getFirstName() != null ? profileDto.getFirstName() : currentUser.getFirstName());
            userUpdate.put("lastName", profileDto.getLastName() != null ? profileDto.getLastName() : currentUser.getLastName());
            userUpdate.put("email", profileDto.getEmail() != null ? profileDto.getEmail() : currentUser.getEmail());
            userUpdate.put("enabled", currentUser.getEnabled());
            userUpdate.put("emailVerified", true);

            Map<String, List<String>> attributes = new HashMap<>();

            String phoneNumber = profileDto.getPhoneNumber() != null ? profileDto.getPhoneNumber() : currentUser.getPhoneNumber();
            if (phoneNumber != null && !phoneNumber.trim().isEmpty()) {
                attributes.put("phoneNumber", Collections.singletonList(phoneNumber));
            }

            UserProfileDto.Role role = profileDto.getRole() != null ? profileDto.getRole() : currentUser.getRole();
            if (role != null) {
                attributes.put("role", Collections.singletonList(role.name()));
            }

            if (currentUser.getAssignedTerminalId() != null) {
                attributes.put("assigned_terminal_id", Collections.singletonList(currentUser.getAssignedTerminalId().toString()));
            }
            if (currentUser.getAssignedPortId() != null) {
                attributes.put("assigned_port_id", Collections.singletonList(currentUser.getAssignedPortId().toString()));
            }
            if (currentUser.getProfilePictureUrl() != null) {
                attributes.put("profile_picture_url", Collections.singletonList(currentUser.getProfilePictureUrl()));
            }
            if (currentUser.getProfilePictureFilename() != null) {
                attributes.put("profile_picture_filename", Collections.singletonList(currentUser.getProfilePictureFilename()));
            }

            userUpdate.put("attributes", attributes);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("Profile updated successfully via Admin API for user: {}", userId);
                Thread.sleep(1000);
                return getUserById(userId);
            } else {
                throw new AuthException("Admin API update failed: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error updating profile via Admin API for user: {}, Status: {}, Body: {}", userId, e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("Admin API update failed: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error updating profile via Admin API for user: {}", userId, e);
            throw new AuthException("Admin API update failed: " + e.getMessage());
        }
    }

    public List<UserProfileDto> getAllUsers() {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users", keycloakServerUrl, realm);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);

            HttpEntity<Void> request = new HttpEntity<>(headers);

            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                List<JsonNode> users = objectMapper.readValue(response.getBody(), new TypeReference<List<JsonNode>>() {});
                return users.stream()
                        .map(user -> {
                            UserProfileDto dto = convertToDto(user);
                            enrichUserWithTerminalInfo(dto);
                            return dto;
                        })
                        .collect(Collectors.toList());
            } else {
                throw new AuthException("Failed to get users: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error getting all users, Status: {}, Body: {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("Failed to get users: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error getting all users", e);
            throw new AuthException("Failed to get users: " + e.getMessage());
        }
    }

    public void deleteUser(String userId) {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);

            HttpEntity<Void> request = new HttpEntity<>(headers);

            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.DELETE, request, Void.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("User deleted successfully: {}", userId);
            } else {
                throw new AuthException("Failed to delete user: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error deleting user: {}, Status: {}, Body: {}", userId, e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("Failed to delete user: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error deleting user: {}", userId, e);
            throw new AuthException("Failed to delete user: " + e.getMessage());
        }
    }

    public UserProfileDto getUserByUsername(String username) {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users?username=%s&exact=true", keycloakServerUrl, realm, username);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);

            HttpEntity<Void> request = new HttpEntity<>(headers);

            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                List<JsonNode> users = objectMapper.readValue(response.getBody(), new TypeReference<List<JsonNode>>() {});
                if (users.isEmpty()) {
                    throw new AuthException("User not found: " + username);
                }
                UserProfileDto dto = convertToDto(users.get(0));
                enrichUserWithTerminalInfo(dto);
                return dto;
            } else {
                throw new AuthException("User not found: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error getting user by username: {}, Status: {}, Body: {}", username, e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("User not found: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error getting user by username: {}", username, e);
            throw new AuthException("User not found: " + e.getMessage());
        }
    }

    public UserProfileDto getUserByEmail(String email) {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users?email=%s&exact=true", keycloakServerUrl, realm, email);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);

            HttpEntity<Void> request = new HttpEntity<>(headers);

            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                List<JsonNode> users = objectMapper.readValue(response.getBody(), new TypeReference<List<JsonNode>>() {});
                if (users.isEmpty()) {
                    throw new AuthException("User not found with email: " + email);
                }
                UserProfileDto dto = convertToDto(users.get(0));
                enrichUserWithTerminalInfo(dto);
                return dto;
            } else {
                throw new AuthException("User not found: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error getting user by email: {}, Status: {}, Body: {}", email, e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("User not found: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error getting user by email: {}", email, e);
            throw new AuthException("User not found: " + e.getMessage());
        }
    }

    public void enableUser(String userId) {
        updateUserStatus(userId, true);
    }

    public void disableUser(String userId) {
        updateUserStatus(userId, false);
    }

    private void updateUserStatus(String userId, boolean enabled) {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            Map<String, Object> userUpdate = new HashMap<>();
            userUpdate.put("enabled", enabled);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);

            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("User {} successfully: {}", enabled ? "enabled" : "disabled", userId);
            } else {
                throw new AuthException("Failed to " + (enabled ? "enable" : "disable") + " user: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            log.error("HTTP error {} user: {}, Status: {}, Body: {}", enabled ? "enabling" : "disabling", userId, e.getStatusCode(), e.getResponseBodyAsString());
            throw new AuthException("Failed to " + (enabled ? "enable" : "disable") + " user: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error {} user: {}", enabled ? "enabling" : "disabling", userId, e);
            throw new AuthException("Failed to " + (enabled ? "enable" : "disable") + " user: " + e.getMessage());
        }
    }

    public UserStatisticsDto getUserStatistics() {
        try {
            List<UserProfileDto> users = getAllUsers();

            long totalUsers = users.size();
            long enabledUsers = users.stream().filter(user -> Boolean.TRUE.equals(user.getEnabled())).count();
            long disabledUsers = totalUsers - enabledUsers;

            long operatorUsers = users.stream()
                    .filter(user -> user.getRole() == UserProfileDto.Role.OPERATOR)
                    .count();

            long administratorUsers = users.stream()
                    .filter(user -> user.getRole() == UserProfileDto.Role.ADMINISTRATOR)
                    .count();

            return new UserStatisticsDto(totalUsers, enabledUsers, disabledUsers, operatorUsers, administratorUsers);

        } catch (Exception e) {
            log.error("Error getting user statistics", e);
            throw new AuthException("Failed to get user statistics: " + e.getMessage());
        }
    }

    private String getCurrentUserId() {
        try {
            Jwt jwt = (Jwt) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            return jwt.getSubject();
        } catch (Exception e) {
            log.error("Error getting current user ID", e);
            throw new AuthException("Failed to get current user information");
        }
    }

    private String getCurrentUserToken() {
        try {
            Jwt jwt = (Jwt) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            return jwt.getTokenValue();
        } catch (Exception e) {
            log.error("Error getting current user token", e);
            throw new AuthException("Failed to get current user token");
        }
    }

    private String getAdminToken() {
        if (adminToken == null || tokenExpiry == null || Instant.now().isAfter(tokenExpiry.minusSeconds(30))) {
            refreshAdminToken();
        }
        return adminToken;
    }

    private void refreshAdminToken() {
        try {
            if (adminUsername == null || adminUsername.trim().isEmpty()) {
                throw new AuthException("Admin username not configured");
            }
            if (adminPassword == null || adminPassword.trim().isEmpty()) {
                throw new AuthException("Admin password not configured");
            }
            if (adminClientId == null || adminClientId.trim().isEmpty()) {
                throw new AuthException("Admin client ID not configured");
            }

            String url = String.format("%s/realms/%s/protocol/openid-connect/token", keycloakServerUrl, realm);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("grant_type", "password");
            formData.add("client_id", adminClientId);
            formData.add("username", adminUsername);
            formData.add("password", adminPassword);

            if (adminClientSecret != null && !adminClientSecret.trim().isEmpty()) {
                formData.add("client_secret", adminClientSecret);
            }

            HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(formData, headers);
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, request, Map.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                Map<String, Object> tokenResponse = response.getBody();
                if (tokenResponse == null || !tokenResponse.containsKey("access_token")) {
                    throw new AuthException("Invalid token response from Keycloak");
                }
                adminToken = (String) tokenResponse.get("access_token");
                int expiresIn = tokenResponse.containsKey("expires_in") ? ((Number) tokenResponse.get("expires_in")).intValue() : 300;
                tokenExpiry = Instant.now().plusSeconds(expiresIn);
                log.info("Admin token refreshed successfully");
            } else {
                throw new AuthException("Failed to get admin token: HTTP " + response.getStatusCode());
            }

        } catch (HttpClientErrorException e) {
            if (e.getStatusCode() == HttpStatus.UNAUTHORIZED) {
                throw new AuthException("Invalid admin credentials - check username/password");
            }
            throw new AuthException("Failed to authenticate admin user: " + e.getMessage());
        } catch (Exception e) {
            log.error("Error refreshing admin token", e);
            throw new AuthException("Failed to authenticate admin user: " + e.getMessage());
        }
    }

    public void debugUserAttributesDetailed(String userId) {
        try {
            String token = getAdminToken();
            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);

            HttpEntity<Void> request = new HttpEntity<>(headers);
            ResponseEntity<JsonNode> response = restTemplate.exchange(url, HttpMethod.GET, request, JsonNode.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                JsonNode user = response.getBody();
                log.info("=== DEBUG KEYCLOAK USER DATA ===");
                log.info("User ID: {}", userId);
                log.info("Username: {}", user.has("username") ? user.get("username").asText() : "N/A");

                if (user.has("attributes")) {
                    JsonNode attributes = user.get("attributes");
                    log.info("=== ALL USER ATTRIBUTES ===");
                    log.info("Full attributes JSON: {}", attributes.toString());

                    String[] attributesToCheck = {
                            "profile_picture_url",
                            "profile_picture_filename",
                            "profile_picture_updated_at",
                            "assigned_terminal_id",
                            "assigned_port_id",
                            "phoneNumber",
                            "role"
                    };

                    for (String attrName : attributesToCheck) {
                        if (attributes.has(attrName)) {
                            JsonNode attrValue = attributes.get(attrName);
                            log.info("✅ Found attribute [{}]: {}", attrName, attrValue.toString());
                        } else {
                            log.warn("❌ Missing attribute [{}]", attrName);
                        }
                    }
                } else {
                    log.warn("❌ NO ATTRIBUTES FOUND for user!");
                }

                log.info("=== END DEBUG ===");
            } else {
                log.error("Failed to fetch user for debug: HTTP {}", response.getStatusCode());
            }
        } catch (Exception e) {
            log.error("Error debugging user attributes", e);
        }
    }

    public String testSimpleAttributeUpdate(String userId) {
        try {
            log.info("=== SIMPLE ATTRIBUTE TEST ===");
            String token = getAdminToken();
            log.info("✅ Admin token obtained");

            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);
            log.info("URL: {}", url);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            HttpEntity<Void> getRequest = new HttpEntity<>(headers);
            ResponseEntity<JsonNode> getResponse = restTemplate.exchange(url, HttpMethod.GET, getRequest, JsonNode.class);

            if (getResponse.getStatusCode().is2xxSuccessful()) {
                JsonNode currentUser = getResponse.getBody();
                log.info("✅ Current user fetched successfully");
                log.info("User data: {}", currentUser.toString());

                if (currentUser.has("attributes")) {
                    log.info("Current attributes: {}", currentUser.get("attributes").toString());
                } else {
                    log.info("No current attributes found");
                }
            }

            Map<String, Object> updatePayload = new HashMap<>();
            Map<String, List<String>> attributes = new HashMap<>();

            String testValue = "test_" + System.currentTimeMillis();
            attributes.put("simple_test_attr", Collections.singletonList(testValue));

            updatePayload.put("attributes", attributes);

            log.info("UPDATE - Payload: {}", updatePayload);

            HttpEntity<Map<String, Object>> putRequest = new HttpEntity<>(updatePayload, headers);
            ResponseEntity<Void> putResponse = restTemplate.exchange(url, HttpMethod.PUT, putRequest, Void.class);

            log.info("UPDATE - Response status: {}", putResponse.getStatusCode());
            log.info("UPDATE - Response headers: {}", putResponse.getHeaders());

            if (putResponse.getStatusCode().is2xxSuccessful()) {
                log.info("✅ Update request successful");

                Thread.sleep(1000);

                ResponseEntity<JsonNode> verifyResponse = restTemplate.exchange(url, HttpMethod.GET, getRequest, JsonNode.class);

                if (verifyResponse.getStatusCode().is2xxSuccessful()) {
                    JsonNode updatedUser = verifyResponse.getBody();
                    log.info("VERIFY - Updated user data: {}", updatedUser.toString());

                    if (updatedUser.has("attributes")) {
                        JsonNode updatedAttributes = updatedUser.get("attributes");
                        log.info("VERIFY - Updated attributes: {}", updatedAttributes.toString());

                        if (updatedAttributes.has("simple_test_attr")) {
                            log.info("✅ SUCCESS! Attribute was saved: {}", updatedAttributes.get("simple_test_attr"));
                            return "SUCCESS - Attribute saved successfully";
                        } else {
                            log.error("❌ FAILURE! Attribute was NOT saved");
                            return "FAILURE - Attribute was not saved";
                        }
                    } else {
                        log.error("❌ FAILURE! No attributes found after update");
                        return "FAILURE - No attributes found";
                    }
                }
            } else {
                log.error("❌ Update request failed: HTTP {}", putResponse.getStatusCode());
                return "FAILURE - HTTP " + putResponse.getStatusCode();
            }

            return "UNKNOWN";

        } catch (Exception e) {
            log.error("Simple attribute test error", e);
            return "ERROR: " + e.getMessage();
        }
    }

    public String testCompleteUserUpdate(String userId) {
        try {
            log.info("=== COMPLETE PAYLOAD TEST ===");
            String token = getAdminToken();
            UserProfileDto currentUser = getUserById(userId);

            String url = String.format("%s/admin/realms/%s/users/%s", keycloakServerUrl, realm, userId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(token);

            Map<String, Object> userUpdate = new HashMap<>();
            userUpdate.put("id", userId);
            userUpdate.put("username", currentUser.getUsername());
            userUpdate.put("firstName", currentUser.getFirstName());
            userUpdate.put("lastName", currentUser.getLastName());
            userUpdate.put("email", currentUser.getEmail());
            userUpdate.put("enabled", currentUser.getEnabled());
            userUpdate.put("emailVerified", true);

            Map<String, List<String>> attributes = new HashMap<>();

            if (currentUser.getPhoneNumber() != null) {
                attributes.put("phoneNumber", Collections.singletonList(currentUser.getPhoneNumber()));
            }
            if (currentUser.getRole() != null) {
                attributes.put("role", Collections.singletonList(currentUser.getRole().name()));
            }
            if (currentUser.getAssignedTerminalId() != null) {
                attributes.put("assigned_terminal_id", Collections.singletonList(currentUser.getAssignedTerminalId().toString()));
            }
            if (currentUser.getAssignedPortId() != null) {
                attributes.put("assigned_port_id", Collections.singletonList(currentUser.getAssignedPortId().toString()));
            }

            String testValue = "complete_test_" + System.currentTimeMillis();
            attributes.put("complete_test_attr", Collections.singletonList(testValue));

            userUpdate.put("attributes", attributes);

            log.info("COMPLETE - Payload: {}", userUpdate);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(userUpdate, headers);
            ResponseEntity<Void> response = restTemplate.exchange(url, HttpMethod.PUT, request, Void.class);

            log.info("COMPLETE - Response status: {}", response.getStatusCode());

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("✅ Complete update successful");
                Thread.sleep(2000);
                UserProfileDto updatedUser = getUserById(userId);
                log.info("COMPLETE - Verification completed, check logs above");
                return "Complete payload test completed - check logs";
            } else {
                return "Complete payload test failed: HTTP " + response.getStatusCode();
            }

        } catch (Exception e) {
            log.error("Complete payload test error", e);
            return "ERROR: " + e.getMessage();
        }
    }

    public void verifyKeycloakConfiguration() {
        try {
            log.info("=== KEYCLOAK CONFIGURATION VERIFICATION ===");
            log.info("Keycloak Server URL: {}", keycloakServerUrl);
            log.info("Realm: {}", realm);
            log.info("Admin Client ID: {}", adminClientId);

            String token = getAdminToken();
            log.info("✅ Admin token obtained successfully");

            String url = String.format("%s/admin/realms/%s/users", keycloakServerUrl, realm);
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(token);

            HttpEntity<Void> request = new HttpEntity<>(headers);
            ResponseEntity<String> response = restTemplate.exchange(url + "?max=1", HttpMethod.GET, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("✅ Admin API access verified");
            } else {
                log.error("❌ Admin API access failed: HTTP {}", response.getStatusCode());
            }

            log.info("=== END CONFIGURATION VERIFICATION ===");
        } catch (Exception e) {
            log.error("❌ Keycloak configuration verification failed", e);
        }
    }

    public String getKeycloakServerUrl() {
        return keycloakServerUrl;
    }

    public String getRealm() {
        return realm;
    }
}