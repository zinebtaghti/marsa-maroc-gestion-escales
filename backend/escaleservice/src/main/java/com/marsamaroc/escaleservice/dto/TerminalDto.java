package com.marsamaroc.escaleservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TerminalDto {
    private Long id;
    private String code;
    private String designation;
    private String description;
    private Long portId;
    private String cargoTypeCode;
}