package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.enums.StatutEscale;

import java.time.LocalDateTime;
import java.util.List;

public interface EscaleService {

    List<EscaleDto> getAllEscales();

    EscaleDto getEscaleById(Long id);

    EscaleDto getEscaleByNumero(String numero);

    List<EscaleDto> getEscalesByStatut(StatutEscale statut);

    List<EscaleDto> getEscalesByNavire(Long navireId);

    List<EscaleDto> getEscalesByTerminal(Long terminalId);

    List<EscaleDto> getEscalesByDateRange(LocalDateTime debut, LocalDateTime fin);

    EscaleDto createEscale(CreateEscaleRequest request, String createdBy);

    EscaleDto updateEscale(Long id, UpdateEscaleRequest request, String updatedBy);

    EscaleDto changeStatus(Long id, ChangeStatusRequest request, String updatedBy);

    void deleteEscale(Long id);

    EscaleStatisticsDto getStatistics();
}