package com.marsamaroc.escaleservice.controller;

import com.marsamaroc.escaleservice.dto.DocumentUploadRequest;
import com.marsamaroc.escaleservice.dto.EscaleDto;
import com.marsamaroc.escaleservice.dto.FileUploadResponse;
import com.marsamaroc.escaleservice.enums.DocumentType;
import com.marsamaroc.escaleservice.service.DocumentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/escales/{escaleId}/documents")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "*")
public class DocumentController {

    private final DocumentService documentService;

    @PostMapping(value = "/ad", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<FileUploadResponse> uploadDocumentAd(
            @PathVariable Long escaleId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        log.debug("POST /api/escales/{}/documents/ad - Upload document AD", escaleId);

        String updatedBy = authentication.getName();
        FileUploadResponse response = documentService.uploadDocument(escaleId, DocumentType.AD, file, updatedBy);

        if (response.getFileUrl() != null) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }

    @PostMapping(value = "/dap", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<FileUploadResponse> uploadDocumentDap(
            @PathVariable Long escaleId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        log.debug("POST /api/escales/{}/documents/dap - Upload document DAP", escaleId);

        String updatedBy = authentication.getName();
        FileUploadResponse response = documentService.uploadDocument(escaleId, DocumentType.DAP, file, updatedBy);

        if (response.getFileUrl() != null) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }

    @PostMapping(value = "/upload-multiple", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<?> uploadMultipleDocuments(
            @PathVariable Long escaleId,
            @RequestParam(value = "ad", required = false) MultipartFile adFile,
            @RequestParam(value = "dap", required = false) MultipartFile dapFile,
            Authentication authentication) {

        log.debug("POST /api/escales/{}/documents/upload-multiple - Upload multiple documents", escaleId);

        String updatedBy = authentication.getName();

        FileUploadResponse adResponse = null;
        FileUploadResponse dapResponse = null;

        // Upload AD si fourni
        if (adFile != null && !adFile.isEmpty()) {
            adResponse = documentService.uploadDocument(escaleId, DocumentType.AD, adFile, updatedBy);
        }

        // Upload DAP si fourni
        if (dapFile != null && !dapFile.isEmpty()) {
            dapResponse = documentService.uploadDocument(escaleId, DocumentType.DAP, dapFile, updatedBy);
        }

        // Créer la réponse
        MultipleUploadResponse response = new MultipleUploadResponse();
        response.setAdUpload(adResponse);
        response.setDapUpload(dapResponse);

        boolean hasError = (adResponse != null && adResponse.getFileUrl() == null) ||
                (dapResponse != null && dapResponse.getFileUrl() == null);

        if (hasError) {
            return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT).body(response);
        } else {
            return ResponseEntity.ok(response);
        }
    }

    @PutMapping("/urls")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<EscaleDto> updateDocumentUrls(
            @PathVariable Long escaleId,
            @RequestBody DocumentUploadRequest request,
            Authentication authentication) {

        log.debug("PUT /api/escales/{}/documents/urls - Mise à jour des URLs", escaleId);

        String updatedBy = authentication.getName();
        EscaleDto updatedEscale = documentService.updateDocuments(escaleId, request, updatedBy);

        return ResponseEntity.ok(updatedEscale);
    }

    @DeleteMapping("/ad")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteDocumentAd(
            @PathVariable Long escaleId,
            Authentication authentication) {

        log.debug("DELETE /api/escales/{}/documents/ad - Suppression document AD", escaleId);

        String updatedBy = authentication.getName();
        boolean deleted = documentService.deleteDocument(escaleId, DocumentType.AD, updatedBy);

        if (deleted) {
            return ResponseEntity.noContent().build();
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/dap")
    @PreAuthorize("hasRole('OPERATOR')")
    public ResponseEntity<Void> deleteDocumentDap(
            @PathVariable Long escaleId,
            Authentication authentication) {

        log.debug("DELETE /api/escales/{}/documents/dap - Suppression document DAP", escaleId);

        String updatedBy = authentication.getName();
        boolean deleted = documentService.deleteDocument(escaleId, DocumentType.DAP, updatedBy);

        if (deleted) {
            return ResponseEntity.noContent().build();
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // Classe interne pour la réponse d'upload multiple
    @lombok.Data
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class MultipleUploadResponse {
        private FileUploadResponse adUpload;
        private FileUploadResponse dapUpload;

        public boolean hasErrors() {
            return (adUpload != null && adUpload.getFileUrl() == null) ||
                    (dapUpload != null && dapUpload.getFileUrl() == null);
        }
    }
}