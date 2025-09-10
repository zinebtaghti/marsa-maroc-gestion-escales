package com.marsamaroc.terminalservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PortDto {
    private Long id;
    private String code;
    private String name;
    private String country;
    private String city;
}