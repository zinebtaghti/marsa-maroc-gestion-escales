package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.enums.TypeContenant;

import java.util.List;

public interface DeclarationMarchandiseService {

    // ===== CONNAISSEMENT =====
    ConnaissementDto createConnaissement(CreateConnaissementRequest request, String createdBy);
    ConnaissementDto updateConnaissement(Long id, CreateConnaissementRequest request, String updatedBy);
    void deleteConnaissement(Long id);
    ConnaissementDto getConnaissementById(Long id);
    List<ConnaissementDto> getConnaissementsByVisiteMaritimeId(Long visiteMaritimeId);
    List<ConnaissementDto> getConnaissementsByTypeContenant(Long visiteMaritimeId, TypeContenant typeContenant);

    // ===== CONTENEUR =====
    ConteneurDto createConteneur(CreateConteneurRequest request, String createdBy);
    ConteneurDto updateConteneur(Long id, CreateConteneurRequest request, String updatedBy);
    void deleteConteneur(Long id);
    ConteneurDto getConteneurById(Long id);
    List<ConteneurDto> getConteneursByConnaissementId(Long connaissementId);
    List<ConteneurDto> getConteneursByVisiteMaritimeId(Long visiteMaritimeId);

    // ===== RORO =====
    RoRoDto createRoRo(CreateRoRoRequest request, String createdBy);
    RoRoDto updateRoRo(Long id, CreateRoRoRequest request, String updatedBy);
    void deleteRoRo(Long id);
    RoRoDto getRoRoById(Long id);
    List<RoRoDto> getRoRosByConnaissementId(Long connaissementId);
    List<RoRoDto> getRoRosByVisiteMaritimeId(Long visiteMaritimeId);
    List<String> getDistinctMarques();
    List<String> getDistinctModelesByMarque(String marque);

    // ===== DIVERS =====
    DiversDto createDivers(CreateDiversRequest request, String createdBy);
    DiversDto updateDivers(Long id, CreateDiversRequest request, String updatedBy);
    void deleteDivers(Long id);
    DiversDto getDiversById(Long id);
    List<DiversDto> getDiversByConnaissementId(Long connaissementId);
    List<DiversDto> getDiversByVisiteMaritimeId(Long visiteMaritimeId);
    List<String> getDistinctCodesMarchandise();

    // ===== DÉCLARATION COMPLÈTE =====
    DeclarationMarchandiseDto getDeclarationCompleteByVisiteMaritimeId(Long visiteMaritimeId);
}
