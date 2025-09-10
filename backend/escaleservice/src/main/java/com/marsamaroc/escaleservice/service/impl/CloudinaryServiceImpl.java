package com.marsamaroc.escaleservice.service.impl;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.marsamaroc.escaleservice.dto.FileUploadResponse;
import com.marsamaroc.escaleservice.enums.DocumentType;
import com.marsamaroc.escaleservice.service.CloudinaryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class CloudinaryServiceImpl implements CloudinaryService {

    private final Cloudinary cloudinary;

    @Override
    public FileUploadResponse uploadFile(MultipartFile file, DocumentType documentType, String escaleNumero) {
        try {
            // Validation du fichier
            if (file.isEmpty()) {
                return FileUploadResponse.error("Le fichier est vide");
            }

            // Validation du type de fichier
            String contentType = file.getContentType();
            if (!isValidFileType(contentType)) {
                return FileUploadResponse.error("Type de fichier non autorisé. Seuls PDF, JPG, PNG sont acceptés");
            }

            // Validation de la taille (10MB max)
            if (file.getSize() > 10 * 1024 * 1024) {
                return FileUploadResponse.error("La taille du fichier ne peut pas dépasser 10MB");
            }

            // Construction du nom du dossier et du fichier
            String folder = "escales/" + documentType.getFolderPrefix();
            String fileName = generateFileName(escaleNumero, documentType, file.getOriginalFilename());

            // Déterminer le resource_type selon le type de fichier
            String resourceType = contentType.equals("application/pdf") ? "raw" : "image";

            // Upload vers Cloudinary
            Map<String, Object> uploadResult = cloudinary.uploader().upload(file.getBytes(),
                    ObjectUtils.asMap(
                            "folder", folder,
                            "public_id", fileName,
                            "resource_type", resourceType,  // "raw" pour PDF, "image" pour images
                            "overwrite", true,
                            "use_filename", true,
                            "unique_filename", false
                    ));

            String fileUrl = (String) uploadResult.get("secure_url");
            String publicId = (String) uploadResult.get("public_id");

            log.info("Fichier uploadé avec succès: {} -> {}", fileName, fileUrl);

            return FileUploadResponse.success(
                    file.getOriginalFilename(),
                    fileUrl,
                    publicId,
                    contentType,
                    file.getSize()
            );

        } catch (IOException e) {
            log.error("Erreur lors de l'upload du fichier: {}", e.getMessage());
            return FileUploadResponse.error("Erreur lors de l'upload: " + e.getMessage());
        }
    }

    @Override
    public boolean deleteFile(String publicId) {
        if (publicId == null || publicId.trim().isEmpty()) {
            log.warn("Public ID vide, suppression ignorée");
            return true; // Considérer comme succès si pas de fichier à supprimer
        }

        try {
            log.debug("Tentative de suppression du fichier avec public_id: {}", publicId);

            // Essayer de supprimer comme ressource "raw" (pour PDF)
            Map<String, Object> result = cloudinary.uploader().destroy(publicId,
                    ObjectUtils.asMap("resource_type", "raw"));

            String status = (String) result.get("result");

            // Si échec avec "raw", essayer avec "image"
            if (!"ok".equals(status)) {
                log.debug("Suppression 'raw' échouée ({}), tentative avec 'image'", status);
                result = cloudinary.uploader().destroy(publicId,
                        ObjectUtils.asMap("resource_type", "image"));
                status = (String) result.get("result");
            }

            boolean success = "ok".equals(status) || "not found".equals(status);

            if (success) {
                log.info("Fichier supprimé avec succès: {}", publicId);
            } else {
                log.warn("Suppression du fichier échouée: {} (status: {})", publicId, status);
            }

            return success;

        } catch (IOException e) {
            log.error("Erreur lors de la suppression du fichier {}: {}", publicId, e.getMessage());
            return false;
        }
    }
    @Override
    public String getFileUrl(String publicId) {
        return cloudinary.url().secure(true).generate(publicId);
    }

    private boolean isValidFileType(String contentType) {
        return contentType != null && (
                contentType.equals("application/pdf") ||
                        contentType.startsWith("image/jpeg") ||
                        contentType.startsWith("image/jpg") ||
                        contentType.startsWith("image/png")
        );
    }

    private String generateFileName(String escaleNumero, DocumentType documentType, String originalFilename) {
        // Ne pas ajouter d'extension, Cloudinary la gère automatiquement
        String baseFileName = String.format("%s_%s_%d",
                escaleNumero,
                documentType.getFolderPrefix(),
                System.currentTimeMillis()
        );

        return baseFileName;
    }


    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains(".")) {
            return "";
        }
        return filename.substring(filename.lastIndexOf("."));
    }
}