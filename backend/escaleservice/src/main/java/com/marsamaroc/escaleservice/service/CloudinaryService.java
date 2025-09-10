package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.FileUploadResponse;
import com.marsamaroc.escaleservice.enums.DocumentType;
import org.springframework.web.multipart.MultipartFile;

public interface CloudinaryService {

    FileUploadResponse uploadFile(MultipartFile file, DocumentType documentType, String escaleNumero);

    boolean deleteFile(String publicId);

    String getFileUrl(String publicId);
}