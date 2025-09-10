package com.marsamaroc.escaleservice.service.impl;
import com.marsamaroc.escaleservice.dto.DocumentUploadRequest;
import com.marsamaroc.escaleservice.dto.EscaleDto;
import com.marsamaroc.escaleservice.dto.FileUploadResponse;
import com.marsamaroc.escaleservice.entity.Escale;
import com.marsamaroc.escaleservice.enums.DocumentType;
import com.marsamaroc.escaleservice.exception.BusinessRuleException;
import com.marsamaroc.escaleservice.exception.ResourceNotFoundException;
import com.marsamaroc.escaleservice.repository.EscaleRepository;
import com.marsamaroc.escaleservice.service.CloudinaryService;
import com.marsamaroc.escaleservice.service.DocumentService;
import com.marsamaroc.escaleservice.service.TerminalServiceClient;
import com.marsamaroc.escaleservice.service.VesselServiceClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentServiceImpl implements DocumentService {

    private final EscaleRepository escaleRepository;
    private final CloudinaryService cloudinaryService;
    private final VesselServiceClient vesselServiceClient;
    private final TerminalServiceClient terminalServiceClient;

    @Override
    @Transactional
    public FileUploadResponse uploadDocument(Long escaleId, DocumentType documentType, MultipartFile file, String updatedBy) {
        log.debug("Upload du document {} pour l'escale {}", documentType, escaleId);

        // Récupérer l'escale
        Escale escale = escaleRepository.findById(escaleId)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec ID: " + escaleId));

        // Vérifier que l'escale peut être modifiée
        if (escale.getStatut().name().equals("CLOTUREE") || escale.getStatut().name().equals("ANNULEE")) {
            throw new BusinessRuleException("Impossible de modifier les documents d'une escale " + escale.getStatut().getDisplayName());
        }

        // Upload du nouveau fichier AVANT de supprimer l'ancien
        FileUploadResponse uploadResponse = cloudinaryService.uploadFile(file, documentType, escale.getNumero());

        if (uploadResponse.getFileUrl() != null) {
            // Récupérer l'ancienne URL pour suppression
            String oldDocumentUrl = documentType == DocumentType.AD ? escale.getDocumentAd() : escale.getDocumentDap();

            // Mettre à jour l'escale avec la nouvelle URL
            if (documentType == DocumentType.AD) {
                escale.setDocumentAd(uploadResponse.getFileUrl());
            } else {
                escale.setDocumentDap(uploadResponse.getFileUrl());
            }
            escale.setUpdatedBy(updatedBy);
            escaleRepository.save(escale);

            // Supprimer l'ancien document APRÈS la mise à jour (si il existait)
            if (oldDocumentUrl != null && !oldDocumentUrl.trim().isEmpty() && oldDocumentUrl.contains("cloudinary.com")) {
                String oldPublicId = extractPublicIdFromUrl(oldDocumentUrl);
                if (!oldPublicId.isEmpty()) {
                    cloudinaryService.deleteFile(oldPublicId);
                }
            }

            log.info("Document {} mis à jour pour l'escale {}", documentType, escaleId);
        }

        return uploadResponse;
    }


    @Override
    @Transactional
    public EscaleDto updateDocuments(Long escaleId, DocumentUploadRequest request, String updatedBy) {
        log.debug("Mise à jour des URLs de documents pour l'escale {}", escaleId);

        Escale escale = escaleRepository.findById(escaleId)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec ID: " + escaleId));

        escale.setDocumentAd(request.getDocumentAd());
        escale.setDocumentDap(request.getDocumentDap());
        escale.setUpdatedBy(updatedBy);

        Escale savedEscale = escaleRepository.save(escale);
        return mapToDto(savedEscale);
    }

    @Override
    @Transactional
    public boolean deleteDocument(Long escaleId, DocumentType documentType, String updatedBy) {
        log.debug("Suppression du document {} pour l'escale {}", documentType, escaleId);

        Escale escale = escaleRepository.findById(escaleId)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec ID: " + escaleId));

        String documentUrl = documentType == DocumentType.AD ? escale.getDocumentAd() : escale.getDocumentDap();

        if (documentUrl != null && !documentUrl.isEmpty()) {
            String publicId = extractPublicIdFromUrl(documentUrl);
            boolean deleted = cloudinaryService.deleteFile(publicId);

            if (deleted) {
                if (documentType == DocumentType.AD) {
                    escale.setDocumentAd(null);
                } else {
                    escale.setDocumentDap(null);
                }
                escale.setUpdatedBy(updatedBy);
                escaleRepository.save(escale);
            }

            return deleted;
        }

        return false;
    }

    private String extractPublicIdFromUrl(String url) {
        // Extraire le public_id depuis l'URL Cloudinary
        if (url == null || !url.contains("cloudinary.com")) {
            return "";
        }

        try {
            // Exemples URLs:
            // Image: https://res.cloudinary.com/dtw00vl8u/image/upload/v1752525224/escales/ad/20250714-001_ad_1752525219678.jpg
            // PDF: https://res.cloudinary.com/dtw00vl8u/raw/upload/v1752525224/escales/ad/20250714-001_ad_1752525219678.pdf

            String[] urlParts = url.split("/");

            // Trouver l'index de "upload"
            int uploadIndex = -1;
            for (int i = 0; i < urlParts.length; i++) {
                if ("upload".equals(urlParts[i])) {
                    uploadIndex = i;
                    break;
                }
            }

            if (uploadIndex == -1 || uploadIndex + 2 >= urlParts.length) {
                log.warn("Format d'URL Cloudinary non reconnu: {}", url);
                return "";
            }

            // Ignorer la version (v1234567890) et construire le public_id
            StringBuilder publicIdBuilder = new StringBuilder();
            for (int i = uploadIndex + 2; i < urlParts.length; i++) {
                if (i > uploadIndex + 2) {
                    publicIdBuilder.append("/");
                }
                String part = urlParts[i];
                // Pour le dernier élément, enlever l'extension
                if (i == urlParts.length - 1 && part.contains(".")) {
                    part = part.substring(0, part.lastIndexOf("."));
                }
                publicIdBuilder.append(part);
            }

            String publicId = publicIdBuilder.toString();
            log.debug("Public ID extrait: {} depuis URL: {}", publicId, url);
            return publicId;

        } catch (Exception e) {
            log.error("Erreur lors de l'extraction du public_id de l'URL: {}", url, e);
            return "";
        }
    }

    private EscaleDto mapToDto(Escale escale) {
        EscaleDto dto = new EscaleDto(escale);

        // Enrichir avec les données des autres services
        if (vesselServiceClient != null) {
            dto.setNavire(vesselServiceClient.getVesselById(escale.getNavireId()));
        }

        if (terminalServiceClient != null) {
            dto.setTerminal(terminalServiceClient.getTerminalById(escale.getTerminalId()));
        }

        return dto;
    }
}