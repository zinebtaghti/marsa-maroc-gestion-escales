package com.marsamaroc.escaleservice.service;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;

import java.util.List;

public interface VisiteMaritimeService {

    // Création et gestion des AD/DAP
    VisiteMaritimeDto createAD(CreateADRequest request, String createdBy);

    VisiteMaritimeDto addDAP(Long visiteId, CreateDAPRequest request, String updatedBy);

    // Consultation
    List<VisiteMaritimeDto> searchVisitesMaritimes(VisiteMaritimeSearchCriteria criteria);

    VisiteMaritimeDto getVisiteMaritimeById(Long id);

    VisiteMaritimeDto getVisiteMaritimeByNumero(String numeroVisite);

    List<VisiteMaritimeDto> getVisitesByStatut(StatutVisiteMaritime statut);

    // Gestion du statut
    VisiteMaritimeDto changeStatus(Long id, ChangeVisiteStatusRequest request, String updatedBy);

    VisiteMaritimeDto activerVisite(Long id, String updatedBy);

    VisiteMaritimeDto desactiverVisite(Long id, String updatedBy);

    VisiteMaritimeDto cloturerVisite(Long id, String updatedBy);

    VisiteMaritimeDto cancelVisite(Long id, String motif, String updatedBy);

    // Gestion des documents
    VisiteMaritimeDto deleteAD(Long visiteId, String updatedBy);

    VisiteMaritimeDto deleteDAP(Long visiteId, String updatedBy);

    VisiteMaritimeDto updateAD(Long visiteId, CreateADRequest request, String updatedBy);

    VisiteMaritimeDto updateDAP(Long visiteId, CreateDAPRequest request, String updatedBy);

    // Statistiques
    VisiteMaritimeStatisticsDto getStatistics();
}