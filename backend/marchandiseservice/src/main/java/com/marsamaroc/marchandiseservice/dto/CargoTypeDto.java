package com.marsamaroc.marchandiseservice.dto;

import com.marsamaroc.marchandiseservice.enums.CargoTypeCode;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CargoTypeDto {
    private Long id;
    private String code;
    private String designation;
    private String description;
    private String createdBy;
    private LocalDateTime createdAt;
    private String updatedBy;
    private LocalDateTime updatedAt;
    private String updatedByName; // ⬅️ NOUVEAU

    private String createdByName; // ⬅️ NOUVEAU

    public String getCreatedByName() { return createdByName; }
    public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }
    public String getUpdatedByName() { return updatedByName; }
    public void setUpdatedByName(String updatedByName) { this.updatedByName = updatedByName; }

    // Constructeur depuis entité
    public CargoTypeDto(com.marsamaroc.marchandiseservice.entity.CargoType cargoType) {
        this.id = cargoType.getId();
        this.code = cargoType.getCode();
        this.designation = cargoType.getDesignation();
        this.description = cargoType.getDescription();
        this.createdBy = cargoType.getCreatedBy();
        this.createdByName = cargoType.getCreatedByName();  // ⬅️ NOUVEAU
        this.createdAt = cargoType.getCreatedAt();
        this.updatedBy = cargoType.getUpdatedBy();
        this.updatedByName = cargoType.getUpdatedByName();  // ⬅️ NOUVEAU
        this.updatedAt = cargoType.getUpdatedAt();
    }
}