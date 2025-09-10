package com.marsamaroc.escaleservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FileUploadResponse {
    private String fileName;
    private String fileUrl;
    private String publicId;
    private String fileType;
    private Long fileSize;
    private String message;

    public static FileUploadResponse success(String fileName, String fileUrl, String publicId, String fileType, Long fileSize) {
        return new FileUploadResponse(fileName, fileUrl, publicId, fileType, fileSize, "Fichier uploadé avec succès");
    }

    public static FileUploadResponse error(String message) {
        FileUploadResponse response = new FileUploadResponse();
        response.setMessage(message);
        return response;
    }
}
