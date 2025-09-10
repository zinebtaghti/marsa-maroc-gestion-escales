package com.marsamaroc.terminalservice.dto;

import com.marsamaroc.terminalservice.enums.CargoTypeCode;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CargoTypeDto {
    private Long id;
    private String code;
    private String designation;
    private String description;
}