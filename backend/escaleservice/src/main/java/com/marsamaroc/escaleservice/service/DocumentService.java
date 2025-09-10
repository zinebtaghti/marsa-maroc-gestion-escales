package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.DocumentUploadRequest;
import com.marsamaroc.escaleservice.dto.EscaleDto;
import com.marsamaroc.escaleservice.dto.FileUploadResponse;
import com.marsamaroc.escaleservice.enums.DocumentType;
import org.springframework.web.multipart.MultipartFile;

public interface DocumentService {

    FileUploadResponse uploadDocument(Long escaleId, DocumentType documentType, MultipartFile file, String updatedBy);

    EscaleDto updateDocuments(Long escaleId, DocumentUploadRequest request, String updatedBy);

    boolean deleteDocument(Long escaleId, DocumentType documentType, String updatedBy);
}