package com.example.auth_service.controller;

import com.example.auth_service.dto.PasswordChangeRequest;
import com.example.auth_service.dto.UserProfileDto;
import com.example.auth_service.exception.AuthException;
import com.example.auth_service.service.ProfileService;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/profile")
@RequiredArgsConstructor
@Slf4j
public class ProfileController {

    private final ProfileService profileService;

    @Value("${app.upload.path:uploads/profile-pictures/}")
    private String uploadDir;

    @PostConstruct
    public void initUploadDirectory() {
        try {
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
                log.info("Created upload directory: {}", uploadPath.toAbsolutePath());
            } else {
                log.info("Upload directory already exists: {}", uploadPath.toAbsolutePath());
            }
        } catch (IOException e) {
            log.error("Could not create upload directory: {}", uploadDir, e);
            throw new RuntimeException("Failed to initialize upload directory", e);
        }
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileDto> getCurrentUserProfile() {
        log.info("Getting current user profile via ProfileService");
        try {
            UserProfileDto profile = profileService.getCurrentUserProfile();
            return ResponseEntity.ok(profile);
        } catch (AuthException e) {
            log.error("Authentication error getting current user profile: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        } catch (Exception e) {
            log.error("Unexpected error getting current user profile: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PutMapping("/me")
    public ResponseEntity<UserProfileDto> updateProfile(@Valid @RequestBody UserProfileDto profileDto) {
        log.info("Updating current user profile via ProfileService");
        try {
            String userId = getCurrentUserId();
            UserProfileDto updatedProfile = profileService.updateUserProfileWithUserToken(userId, profileDto);
            return ResponseEntity.ok(updatedProfile);
        } catch (AuthException e) {
            log.error("Authentication error during profile update: {}", e.getMessage());
            if (e.getMessage().contains("403") || e.getMessage().contains("Forbidden")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        } catch (Exception e) {
            log.error("Unexpected error during profile update: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PutMapping("/me/password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody PasswordChangeRequest request) {
        log.info("Changing password for current user via ProfileService");
        try {
            profileService.changePassword(request);
            Map<String, String> response = new HashMap<>();
            response.put("message", "Password changed successfully");
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(response);
        } catch (AuthException e) {
            log.error("Authentication error changing password: {}", e.getMessage());
            if (e.getMessage().contains("403") || e.getMessage().contains("Forbidden")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("message", "Password change failed: Access denied"));
            }
            if (e.getMessage().contains("400") || e.getMessage().contains("Bad Request")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("message", "Password change failed: Invalid current password"));
            }
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("message", "Password change failed: Authentication error"));
        } catch (Exception e) {
            log.error("Unexpected error changing password: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("message", "Password change failed: Internal server error"));
        }
    }

    @GetMapping("/statistics")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<UserStatisticsDto> getUserStatistics() {
        log.info("Getting user statistics via ProfileService");
        try {
            UserStatisticsDto statistics = profileService.getUserStatistics();
            return ResponseEntity.ok(statistics);
        } catch (AuthException e) {
            log.error("Error getting user statistics: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        } catch (Exception e) {
            log.error("Unexpected error getting user statistics: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PostMapping(value = "/me/profile-picture", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> uploadProfilePicture(
            @RequestParam("file") MultipartFile file,
            HttpServletRequest request) {

        log.info("Request Content-Type: {}", request.getContentType());
        log.info("File details: name={}, type={}, size={}",
                file != null ? file.getOriginalFilename() : "null",
                file != null ? file.getContentType() : "null",
                file != null ? file.getSize() : 0);

        try {
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("status", "error", "message", "Image file is required"));
            }

            String contentType = file.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                return ResponseEntity.badRequest()
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("status", "error", "message", "Invalid file type. Please upload an image"));
            }

            long maxSize = 10 * 1024 * 1024; // 10MB
            if (file.getSize() > maxSize) {
                return ResponseEntity.badRequest()
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("status", "error", "message", "File size must be less than 10MB"));
            }

            String fileName = profileService.updateProfilePicture(file);
            log.info("Profile picture uploaded successfully, fileName: {}", fileName);

            Map<String, Object> response = new HashMap<>();
            response.put("status", "success");
            response.put("message", "Profile picture uploaded and verified successfully");
            response.put("fileName", file.getOriginalFilename());
            response.put("fileUrl", "/profile/me/profile-picture/file/" + fileName);

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(response);

        } catch (AuthException e) {
            log.error("Authentication error: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("status", "error", "message", "Authentication error: " + e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("status", "error", "message", "Internal server error: " + e.getMessage()));
        }
    }

    @GetMapping("/me/profile-picture/file/{fileName}")
    public ResponseEntity<byte[]> getProfilePictureFile(@PathVariable String fileName) {
        try {
            if (fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
                log.warn("Suspicious file name detected: {}", fileName);
                return ResponseEntity.badRequest().build();
            }

            Path filePath = Paths.get(uploadDir, fileName);
            log.debug("Looking for file at: {}", filePath.toAbsolutePath());

            if (!Files.exists(filePath)) {
                log.warn("File not found: {}", filePath.toAbsolutePath());
                return ResponseEntity.notFound().build();
            }

            Path uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            Path fileAbsolutePath = filePath.toAbsolutePath().normalize();

            if (!fileAbsolutePath.startsWith(uploadPath)) {
                log.warn("File outside upload directory: {}", fileAbsolutePath);
                return ResponseEntity.badRequest().build();
            }

            byte[] imageBytes = Files.readAllBytes(filePath);
            log.debug("File read successfully, size: {} bytes", imageBytes.length);

            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
            }

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(contentType));
            headers.setContentLength(imageBytes.length);
            headers.setCacheControl("max-age=3600");

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(imageBytes);

        } catch (IOException e) {
            log.error("Error reading profile picture file: {}", fileName, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        } catch (Exception e) {
            log.error("Unexpected error serving profile picture file: {}", fileName, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/me/profile-picture")
    public ResponseEntity<Map<String, Object>> getProfilePicture() {
        log.info("Getting profile picture for current user");
        try {
            String profilePicture = profileService.getProfilePicture();

            Map<String, Object> response = new HashMap<>();

            if (profilePicture == null || profilePicture.trim().isEmpty()) {
                log.info("No profile picture found for current user");
                response.put("fileUrl", "");
                return ResponseEntity.ok()
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(response);
            }

            String fileName = profilePicture.replaceAll("/api/profile-pictures/", "").trim();
            log.debug("Normalized fileName from profilePicture: '{}'", fileName);

            String fileUrl = "/profile/me/profile-picture/file/" + fileName;
            response.put("fileUrl", fileUrl);

            log.debug("Returning fileUrl: '{}'", fileUrl);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(response);

        } catch (AuthException e) {
            log.error("Authentication error getting profile picture: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("error", "Authentication error: " + e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error getting profile picture: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("error", "Internal server error: " + e.getMessage()));
        }
    }

    @GetMapping("/{userId}/profile-picture")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<Map<String, Object>> getUserProfilePicture(@PathVariable String userId) {
        log.info("Getting profile picture for user: {}", userId);
        try {
            String profilePicture = profileService.getUserProfilePicture(userId);

            Map<String, Object> response = new HashMap<>();

            if (profilePicture == null || profilePicture.trim().isEmpty()) {
                log.info("No profile picture found for user: {}", userId);
                response.put("fileUrl", "");
                return ResponseEntity.ok()
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(response);
            }

            String fileName = profilePicture.replaceAll("/api/profile-pictures/", "").trim();
            log.debug("Normalized fileName from profilePicture for user {}: '{}'", userId, fileName);

            String fileUrl = "/profile/" + userId + "/profile-picture/file/" + fileName;
            response.put("fileUrl", fileUrl);

            log.debug("Returning fileUrl for user {}: '{}'", userId, fileUrl);
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(response);

        } catch (AuthException e) {
            log.error("Authentication error getting profile picture for user {}: {}", userId, e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("error", "Authentication error: " + e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error getting profile picture for user {}: {}", userId, e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("error", "Internal server error: " + e.getMessage()));
        }
    }

    @GetMapping("/{userId}/profile-picture/file/{fileName}")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ResponseEntity<byte[]> getUserProfilePictureFile(@PathVariable String userId, @PathVariable String fileName) {
        try {
            if (fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
                log.warn("Suspicious file name detected for user {}: {}", userId, fileName);
                return ResponseEntity.badRequest().build();
            }

            Path filePath = Paths.get(uploadDir, fileName);
            log.debug("Looking for file for user {} at: {}", userId, filePath.toAbsolutePath());

            if (!Files.exists(filePath)) {
                log.warn("File not found for user {}: {}", userId, filePath.toAbsolutePath());
                return ResponseEntity.notFound().build();
            }

            Path uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            Path fileAbsolutePath = filePath.toAbsolutePath().normalize();

            if (!fileAbsolutePath.startsWith(uploadPath)) {
                log.warn("File outside upload directory for user {}: {}", userId, fileAbsolutePath);
                return ResponseEntity.badRequest().build();
            }

            byte[] imageBytes = Files.readAllBytes(filePath);
            log.debug("File read successfully for user {}, size: {} bytes", userId, imageBytes.length);

            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = MediaType.APPLICATION_OCTET_STREAM_VALUE;
            }

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(contentType));
            headers.setContentLength(imageBytes.length);
            headers.setCacheControl("max-age=3600");

            return ResponseEntity.ok()
                    .headers(headers)
                    .body(imageBytes);

        } catch (IOException e) {
            log.error("Error reading profile picture file for user {}: {}", userId, fileName, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        } catch (Exception e) {
            log.error("Unexpected error serving profile picture file for user {}: {}", userId, fileName, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @DeleteMapping("/me/profile-picture")
    public ResponseEntity<String> deleteProfilePicture() {
        log.info("Deleting profile picture for current user");
        try {
            String result = profileService.deleteProfilePicture();
            log.info("Profile picture deleted successfully");
            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(result);
        } catch (AuthException e) {
            log.error("Authentication error deleting profile picture: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Failed to delete profile picture: Authentication error");
        } catch (Exception e) {
            log.error("Unexpected error deleting profile picture: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to delete profile picture: Internal server error");
        }
    }

    @PostMapping("/me/test-keycloak-attributes")
    public ResponseEntity<String> testKeycloakAttributes() {
        try {
            String userId = getCurrentUserId();
            log.info("=== TESTING KEYCLOAK ATTRIBUTES ===");

            StringBuilder results = new StringBuilder();

            profileService.verifyKeycloakConfiguration();
            results.append("Configuration check completed.\n");

            profileService.debugUserAttributesDetailed(userId);
            results.append("Current attributes debugged.\n");

            String testResult1 = profileService.testSimpleAttributeUpdate(userId);
            results.append("Simple attribute test: ").append(testResult1).append("\n");

            String testResult2 = profileService.testCompleteUserUpdate(userId);
            results.append("Complete update test: ").append(testResult2).append("\n");

            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Keycloak tests completed. Check logs for details.\n\nResults:\n" + results.toString());

        } catch (Exception e) {
            log.error("Keycloak test failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Test failed: " + e.getMessage());
        }
    }

    @PostMapping("/me/test-simple-attribute")
    public ResponseEntity<String> testSimpleAttribute() {
        try {
            String userId = getCurrentUserId();
            log.info("=== TESTING SIMPLE ATTRIBUTE UPDATE ===");
            log.info("User ID: {}", userId);

            UserProfileDto currentUser = profileService.getUserById(userId);
            log.info("Current user loaded: {}", currentUser.getUsername());
            log.info("Current phoneNumber: {}", currentUser.getPhoneNumber());
            log.info("Current role: {}", currentUser.getRole());

            String result = profileService.testSimpleAttributeUpdate(userId);

            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Test completed. Result: " + result + "\nCheck logs for details.");

        } catch (Exception e) {
            log.error("Simple attribute test failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Test failed: " + e.getMessage());
        }
    }

    @GetMapping("/me/debug-attributes")
    public ResponseEntity<String> debugAttributes() {
        try {
            String userId = getCurrentUserId();
            profileService.debugUserAttributesDetailed(userId);

            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Debug completed. Check server logs for details.");

        } catch (Exception e) {
            log.error("Debug failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.TEXT_PLAIN)
                    .body("Debug failed: " + e.getMessage());
        }
    }

    @GetMapping("/info")
    public ResponseEntity<Map<String, Object>> getUploadInfo() {
        Map<String, Object> info = new HashMap<>();
        try {
            Path uploadPath = Paths.get(uploadDir);
            info.put("uploadDirectory", uploadPath.toAbsolutePath().toString());
            info.put("directoryExists", Files.exists(uploadPath));
            info.put("directoryWritable", Files.isWritable(uploadPath));
            info.put("osName", System.getProperty("os.name"));
            info.put("userDir", System.getProperty("user.dir"));

            return ResponseEntity.ok(info);
        } catch (Exception e) {
            info.put("error", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(info);
        }
    }

    private String getCurrentUserId() {
        try {
            org.springframework.security.oauth2.jwt.Jwt jwt =
                    (org.springframework.security.oauth2.jwt.Jwt) org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            return jwt.getSubject();
        } catch (Exception e) {
            log.error("Error getting current user ID", e);
            throw new AuthException("Failed to get current user information");
        }
    }

    public static class UserStatisticsDto {
        private long totalUsers;
        private long enabledUsers;
        private long disabledUsers;
        private long operatorUsers;
        private long administratorUsers;

        public UserStatisticsDto() {}

        public UserStatisticsDto(long totalUsers, long enabledUsers, long disabledUsers,
                                 long operatorUsers, long administratorUsers) {
            this.totalUsers = totalUsers;
            this.enabledUsers = enabledUsers;
            this.disabledUsers = disabledUsers;
            this.operatorUsers = operatorUsers;
            this.administratorUsers = administratorUsers;
        }

        public long getTotalUsers() { return totalUsers; }
        public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }

        public long getEnabledUsers() { return enabledUsers; }
        public void setEnabledUsers(long enabledUsers) { this.enabledUsers = enabledUsers; }

        public long getDisabledUsers() { return disabledUsers; }
        public void setDisabledUsers(long disabledUsers) { this.disabledUsers = disabledUsers; }

        public long getOperatorUsers() { return operatorUsers; }
        public void setOperatorUsers(long operatorUsers) { this.operatorUsers = operatorUsers; }

        public long getAdministratorUsers() { return administratorUsers; }
        public void setAdministratorUsers(long administratorUsers) { this.administratorUsers = administratorUsers; }
    }
}