package com.example.auth_service.util;



import com.example.auth_service.exception.AuthException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Component
@Slf4j
public class JwtUtil {

    @Value("${keycloak.realm}")
    private String realm;

    /**
     * Extract the current user ID from JWT token
     */
    public String getCurrentUserId() {
        try {
            Jwt jwt = getCurrentJwt();
            return jwt.getSubject();
        } catch (Exception e) {
            log.error("Error extracting current user ID", e);
            throw new AuthException("Failed to get current user information");
        }
    }

    /**
     * Extract the current username from JWT token
     */
    public String getCurrentUsername() {
        try {
            Jwt jwt = getCurrentJwt();
            return jwt.getClaim("preferred_username");
        } catch (Exception e) {
            log.error("Error extracting current username", e);
            throw new AuthException("Failed to get current user information");
        }
    }

    /**
     * Extract the current user email from JWT token
     */
    public String getCurrentUserEmail() {
        try {
            Jwt jwt = getCurrentJwt();
            return jwt.getClaim("email");
        } catch (Exception e) {
            log.error("Error extracting current user email", e);
            throw new AuthException("Failed to get current user information");
        }
    }

    /**
     * Extract the current user roles from JWT token
     */
    @SuppressWarnings("unchecked")
    public List<String> getCurrentUserRoles() {
        try {
            Jwt jwt = getCurrentJwt();

            // Extract roles from realm_access claim
            Map<String, Object> realmAccess = jwt.getClaim("realm_access");
            if (realmAccess != null && realmAccess.containsKey("roles")) {
                return (List<String>) realmAccess.get("roles");
            }

            // Fallback to resource_access
            Map<String, Object> resourceAccess = jwt.getClaim("resource_access");
            if (resourceAccess != null) {
                Map<String, Object> clientAccess = (Map<String, Object>) resourceAccess.get(realm);
                if (clientAccess != null && clientAccess.containsKey("roles")) {
                    return (List<String>) clientAccess.get("roles");
                }
            }

            return List.of();
        } catch (Exception e) {
            log.error("Error extracting current user roles", e);
            throw new AuthException("Failed to get current user roles");
        }
    }

    /**
     * Check if the current user has a specific role
     */
    public boolean hasRole(String role) {
        try {
            List<String> userRoles = getCurrentUserRoles();
            return userRoles.contains(role) || userRoles.contains("ROLE_" + role);
        } catch (Exception e) {
            log.error("Error checking user role", e);
            return false;
        }
    }

    /**
     * Check if the current user is an administrator
     */
    public boolean isAdmin() {
        return hasRole("ADMINISTRATOR");
    }

    /**
     * Check if the current user is an operator
     */
    public boolean isOperator() {
        return hasRole("OPERATOR");
    }

    /**
     * Extract the token expiration time
     */
    public Instant getTokenExpiration() {
        try {
            Jwt jwt = getCurrentJwt();
            return jwt.getExpiresAt();
        } catch (Exception e) {
            log.error("Error extracting token expiration", e);
            throw new AuthException("Failed to get token expiration");
        }
    }

    /**
     * Check if the token is expired
     */
    public boolean isTokenExpired() {
        try {
            Instant expiration = getTokenExpiration();
            return expiration != null && expiration.isBefore(Instant.now());
        } catch (Exception e) {
            log.error("Error checking token expiration", e);
            return true;
        }
    }

    /**
     * Extract the token issued at time
     */
    public Instant getTokenIssuedAt() {
        try {
            Jwt jwt = getCurrentJwt();
            return jwt.getIssuedAt();
        } catch (Exception e) {
            log.error("Error extracting token issued at", e);
            throw new AuthException("Failed to get token issued at");
        }
    }

    /**
     * Extract a specific claim from the JWT token
     */
    public <T> T getClaim(String claimName, Class<T> claimType) {
        try {
            Jwt jwt = getCurrentJwt();
            return jwt.getClaim(claimName);
        } catch (Exception e) {
            log.error("Error extracting claim: {}", claimName, e);
            throw new AuthException("Failed to get claim: " + claimName);
        }
    }

    /**
     * Get all claims from the JWT token
     */
    public Map<String, Object> getAllClaims() {
        try {
            Jwt jwt = getCurrentJwt();
            return jwt.getClaims();
        } catch (Exception e) {
            log.error("Error extracting all claims", e);
            throw new AuthException("Failed to get all claims");
        }
    }

    /**
     * Get the current JWT token from security context
     */
    private Jwt getCurrentJwt() {
        try {
            return (Jwt) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        } catch (Exception e) {
            log.error("Error getting current JWT token", e);
            throw new AuthException("No valid JWT token found in security context");
        }
    }

    /**
     * Extract user information from JWT token
     */
    public UserInfo getCurrentUserInfo() {
        try {
            Jwt jwt = getCurrentJwt();

            return new UserInfo(
                    jwt.getSubject(),
                    jwt.getClaim("preferred_username"),
                    jwt.getClaim("email"),
                    jwt.getClaim("given_name"),
                    jwt.getClaim("family_name"),
                    getCurrentUserRoles()
            );
        } catch (Exception e) {
            log.error("Error extracting user info", e);
            throw new AuthException("Failed to get user information");
        }
    }

    /**
     * User information extracted from JWT token
     */
    public static class UserInfo {
        private String id;
        private String username;
        private String email;
        private String firstName;
        private String lastName;
        private List<String> roles;

        public UserInfo(String id, String username, String email, String firstName, String lastName, List<String> roles) {
            this.id = id;
            this.username = username;
            this.email = email;
            this.firstName = firstName;
            this.lastName = lastName;
            this.roles = roles;
        }

        // Getters
        public String getId() { return id; }
        public String getUsername() { return username; }
        public String getEmail() { return email; }
        public String getFirstName() { return firstName; }
        public String getLastName() { return lastName; }
        public List<String> getRoles() { return roles; }

        // Setters
        public void setId(String id) { this.id = id; }
        public void setUsername(String username) { this.username = username; }
        public void setEmail(String email) { this.email = email; }
        public void setFirstName(String firstName) { this.firstName = firstName; }
        public void setLastName(String lastName) { this.lastName = lastName; }
        public void setRoles(List<String> roles) { this.roles = roles; }
    }
}