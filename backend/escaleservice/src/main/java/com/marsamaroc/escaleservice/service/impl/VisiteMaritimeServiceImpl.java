package com.marsamaroc.escaleservice.service.impl;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.entity.*;
import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import com.marsamaroc.escaleservice.exception.BusinessRuleException;
import com.marsamaroc.escaleservice.exception.InvalidStatusTransitionException;
import com.marsamaroc.escaleservice.exception.ResourceNotFoundException;
import com.marsamaroc.escaleservice.repository.*;
import com.marsamaroc.escaleservice.service.*;
import com.marsamaroc.escaleservice.specification.VisiteMaritimeSpecification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class VisiteMaritimeServiceImpl implements VisiteMaritimeService {

    private final VisiteMaritimeRepository visiteMaritimeRepository;
    private final ADRepository adRepository;
    private final DAPRepository dapRepository;
    private final NumeroVisiteGeneratorService numeroVisiteGeneratorService;

    // Services clients
    private final VesselServiceClient vesselServiceClient;
    private final TerminalServiceClient terminalServiceClient;
    private final PortServiceClient portServiceClient;
    private final AgentMaritimeService agentMaritimeService;

    // Service de permissions
    private final TerminalPermissionService terminalPermissionService;

    @Override
    @Transactional
    public VisiteMaritimeDto createAD(CreateADRequest request, String createdBy) {
        log.debug("Création AD et visite maritime: {}", request);

        // ===== CONTRÔLES D'ACCÈS ET PERMISSIONS =====

        // 1. Vérifier l'accès au terminal
        terminalPermissionService.validateTerminalAccess(request.getTerminalId(), "création d'AD");

        // 2. Vérifier la configuration des ports selon le type de visite
        terminalPermissionService.validatePortConfiguration(
                request.getTypeVisite(),
                request.getPortChargementId(),
                request.getPortDechargementId(),
                "création d'AD"
        );

        // ===== CONTRÔLES MÉTIER =====

        // Vérifier que le numéro AD n'existe pas déjà
        if (adRepository.existsByNumeroAd(request.getNumeroAd())) {
            throw new BusinessRuleException("Le numéro AD " + request.getNumeroAd() + " existe déjà");
        }

        // Vérifier que les entités référencées existent
        validateReferencedEntities(
                request.getNavireId(),
                request.getTerminalId(),
                request.getAgentMaritimeId(),
                request.getPortChargementId(),
                request.getPortDechargementId()
        );

        // ===== CRÉATION DES ENTITÉS =====

        // Créer l'AD
        AD ad = new AD();
        ad.setNumeroAd(request.getNumeroAd());
        ad.setNavireId(request.getNavireId());
        ad.setTerminalId(request.getTerminalId());
        ad.setAgentMaritimeId(request.getAgentMaritimeId());
        ad.setDateEta(request.getDateEta());
        ad.setTypeVisite(request.getTypeVisite());
        ad.setPortChargementId(request.getPortChargementId());
        ad.setPortDechargementId(request.getPortDechargementId());
        ad.setCreatedBy(createdBy);

        AD savedAd = adRepository.save(ad);

        // Créer automatiquement la visite maritime
        String numeroVisite = numeroVisiteGeneratorService.generateNumeroVisite();

        VisiteMaritime visiteMaritime = new VisiteMaritime();
        visiteMaritime.setNumeroVisite(numeroVisite);
        visiteMaritime.setNavireId(request.getNavireId());
        visiteMaritime.setTerminalId(request.getTerminalId());
        visiteMaritime.setAgentMaritimeId(request.getAgentMaritimeId());
        visiteMaritime.setDateEta(request.getDateEta());
        visiteMaritime.setTypeVisite(request.getTypeVisite());
        visiteMaritime.setStatut(StatutVisiteMaritime.PREVUE);
        visiteMaritime.setAd(savedAd);
        visiteMaritime.setCreatedBy(createdBy);

        VisiteMaritime savedVisite = visiteMaritimeRepository.save(visiteMaritime);

        log.info("AD et visite maritime créés: AD={}, Visite={}, Type={}",
                savedAd.getId(), savedVisite.getNumeroVisite(), request.getTypeVisite());

        return mapToDto(savedVisite);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto addDAP(Long visiteId, CreateDAPRequest request, String updatedBy) {
        log.debug("Ajout DAP à la visite {}: {}", visiteId, request);

        // ===== CONTRÔLES D'ACCÈS ET PERMISSIONS =====

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findByIdWithDetails(visiteId)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec ID: " + visiteId));

        // 1. Vérifier l'accès au terminal de la visite existante
        terminalPermissionService.validateVisiteAccess(visiteId, visiteMaritime.getTerminalId(), "ajout de DAP");

        // 2. Vérifier l'accès au nouveau terminal
        terminalPermissionService.validateTerminalAccess(request.getTerminalId(), "ajout de DAP");

        // 3. Vérifier la configuration des ports selon le type de visite
        terminalPermissionService.validatePortConfiguration(
                request.getTypeVisite(),
                request.getPortChargementId(),
                request.getPortDechargementId(),
                "ajout de DAP"
        );

        // ===== CONTRÔLES MÉTIER =====

        // Vérifier que la visite est en statut PREVUE
        if (visiteMaritime.getStatut() != StatutVisiteMaritime.PREVUE) {
            throw new BusinessRuleException("Impossible d'ajouter un DAP à une visite en statut " + visiteMaritime.getStatut());
        }

        // Vérifier que le DAP n'existe pas déjà
        if (visiteMaritime.getDap() != null) {
            throw new BusinessRuleException("Un DAP existe déjà pour cette visite maritime");
        }

        // Vérifier que le numéro DAP n'existe pas déjà
        if (dapRepository.existsByNumeroDap(request.getNumeroDap())) {
            throw new BusinessRuleException("Le numéro DAP " + request.getNumeroDap() + " existe déjà");
        }

        // Vérifier les entités référencées
        validateReferencedEntities(
                request.getNavireId(),
                request.getTerminalId(),
                request.getAgentMaritimeId(),
                request.getPortChargementId(),
                request.getPortDechargementId()
        );

        // Vérifier la cohérence avec l'AD existant
        if (visiteMaritime.getAd() != null && !visiteMaritime.getAd().getTypeVisite().equals(request.getTypeVisite())) {
            throw new BusinessRuleException(String.format(
                    "Le type de visite du DAP (%s) doit correspondre à celui de l'AD (%s)",
                    request.getTypeVisite(), visiteMaritime.getAd().getTypeVisite()
            ));
        }

        // ===== CRÉATION DU DAP =====

        // Créer le DAP
        DAP dap = new DAP();
        dap.setNumeroDap(request.getNumeroDap());
        dap.setNavireId(request.getNavireId());
        dap.setTerminalId(request.getTerminalId());
        dap.setAgentMaritimeId(request.getAgentMaritimeId());
        dap.setDateEta(request.getDateEta());
        dap.setDateEtd(request.getDateEtd());
        dap.setTypeVisite(request.getTypeVisite());
        dap.setPortChargementId(request.getPortChargementId());
        dap.setPortDechargementId(request.getPortDechargementId());
        dap.setCreatedBy(updatedBy);

        DAP savedDap = dapRepository.save(dap);

        // Mettre à jour la visite maritime avec les infos du DAP
        visiteMaritime.setDap(savedDap);
        visiteMaritime.setNavireId(request.getNavireId());
        visiteMaritime.setTerminalId(request.getTerminalId());
        visiteMaritime.setAgentMaritimeId(request.getAgentMaritimeId());
        visiteMaritime.setDateEta(request.getDateEta());
        visiteMaritime.setDateEtd(request.getDateEtd());
        visiteMaritime.setTypeVisite(request.getTypeVisite());
        visiteMaritime.setStatut(StatutVisiteMaritime.VALIDEE);
        visiteMaritime.setUpdatedBy(updatedBy);

        VisiteMaritime updatedVisite = visiteMaritimeRepository.save(visiteMaritime);

        log.info("DAP ajouté à la visite {}, statut changé vers VALIDEE, Type: {}",
                visiteId, request.getTypeVisite());

        return mapToDto(updatedVisite);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VisiteMaritimeDto> searchVisitesMaritimes(VisiteMaritimeSearchCriteria criteria) {
        log.debug("Recherche de visites maritimes avec critères: {}", criteria);

        Specification<VisiteMaritime> spec = VisiteMaritimeSpecification.withCriteria(criteria);

        List<VisiteMaritime> visites = visiteMaritimeRepository.findAll(spec);

        // Filtrer selon les permissions de l'utilisateur
        List<TerminalDto> accessibleTerminals = terminalPermissionService.getUserAccessibleTerminals();
        List<Long> accessibleTerminalIds = accessibleTerminals.stream()
                .map(TerminalDto::getId)
                .collect(Collectors.toList());

        return visites.stream()
                .filter(visite -> accessibleTerminalIds.isEmpty() || accessibleTerminalIds.contains(visite.getTerminalId()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public VisiteMaritimeDto getVisiteMaritimeById(Long id) {
        log.debug("Récupération de la visite maritime avec ID: {}", id);

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec ID: " + id));

        // Vérifier l'accès à cette visite
        terminalPermissionService.validateVisiteAccess(id, visiteMaritime.getTerminalId(), "consultation");

        return mapToDto(visiteMaritime);
    }

    @Override
    @Transactional(readOnly = true)
    public VisiteMaritimeDto getVisiteMaritimeByNumero(String numeroVisite) {
        log.debug("Récupération de la visite maritime avec numéro: {}", numeroVisite);

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findByNumeroVisite(numeroVisite)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec numéro: " + numeroVisite));

        // Vérifier l'accès à cette visite
        terminalPermissionService.validateVisiteAccess(visiteMaritime.getId(), visiteMaritime.getTerminalId(), "consultation");

        return mapToDto(visiteMaritime);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VisiteMaritimeDto> getVisitesByStatut(StatutVisiteMaritime statut) {
        log.debug("Récupération des visites par statut: {}", statut);

        List<VisiteMaritime> visites = visiteMaritimeRepository.findByStatut(statut);

        // Filtrer selon les permissions de l'utilisateur
        List<TerminalDto> accessibleTerminals = terminalPermissionService.getUserAccessibleTerminals();
        List<Long> accessibleTerminalIds = accessibleTerminals.stream()
                .map(TerminalDto::getId)
                .collect(Collectors.toList());

        return visites.stream()
                .filter(visite -> accessibleTerminalIds.isEmpty() || accessibleTerminalIds.contains(visite.getTerminalId()))
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public VisiteMaritimeDto changeStatus(Long id, ChangeVisiteStatusRequest request, String updatedBy) {
        log.debug("Changement de statut de la visite {} vers {}", id, request.getNouveauStatut());

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec ID: " + id));

        // Vérifier l'accès à cette visite
        terminalPermissionService.validateVisiteAccess(id, visiteMaritime.getTerminalId(), "changement de statut");

        // Vérifier que la transition est autorisée
        if (!visiteMaritime.getStatut().canTransitionTo(request.getNouveauStatut())) {
            throw new InvalidStatusTransitionException(
                    "Transition non autorisée de " + visiteMaritime.getStatut() + " vers " + request.getNouveauStatut()
            );
        }

        StatutVisiteMaritime ancienStatut = visiteMaritime.getStatut();
        visiteMaritime.setStatut(request.getNouveauStatut());
        visiteMaritime.setUpdatedBy(updatedBy);

        // Ajouter le motif aux observations si fourni
        if (request.getMotif() != null && !request.getMotif().trim().isEmpty()) {
            addObservation(visiteMaritime, String.format("Changement de statut %s -> %s: %s",
                    ancienStatut, request.getNouveauStatut(), request.getMotif()));
        }

        VisiteMaritime updatedVisite = visiteMaritimeRepository.save(visiteMaritime);

        log.info("Statut de la visite {} changé de {} vers {}", id, ancienStatut, request.getNouveauStatut());

        return mapToDto(updatedVisite);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto activerVisite(Long id, String updatedBy) {
        ChangeVisiteStatusRequest request = new ChangeVisiteStatusRequest();
        request.setNouveauStatut(StatutVisiteMaritime.ACTIVEE);
        request.setMotif("Activation de la visite maritime");
        return changeStatus(id, request, updatedBy);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto desactiverVisite(Long id, String updatedBy) {
        ChangeVisiteStatusRequest request = new ChangeVisiteStatusRequest();
        request.setNouveauStatut(StatutVisiteMaritime.VALIDEE);
        request.setMotif("Désactivation de la visite maritime");
        return changeStatus(id, request, updatedBy);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto cloturerVisite(Long id, String updatedBy) {
        ChangeVisiteStatusRequest request = new ChangeVisiteStatusRequest();
        request.setNouveauStatut(StatutVisiteMaritime.CLOTUREE);
        request.setMotif("Clôture de la visite maritime");
        return changeStatus(id, request, updatedBy);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto cancelVisite(Long id, String motif, String updatedBy) {
        ChangeVisiteStatusRequest request = new ChangeVisiteStatusRequest();
        request.setNouveauStatut(StatutVisiteMaritime.ANNULEE);
        request.setMotif(motif != null ? motif : "Annulation de la visite maritime");
        return changeStatus(id, request, updatedBy);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto deleteAD(Long visiteId, String updatedBy) {
        log.debug("Suppression AD de la visite {}", visiteId);

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findByIdWithDetails(visiteId)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec ID: " + visiteId));

        // Vérifier l'accès à cette visite
        terminalPermissionService.validateVisiteAccess(visiteId, visiteMaritime.getTerminalId(), "suppression d'AD");

        // Vérifier que la visite est en statut PREVUE
        if (visiteMaritime.getStatut() != StatutVisiteMaritime.PREVUE) {
            throw new BusinessRuleException("Impossible de supprimer l'AD d'une visite en statut " + visiteMaritime.getStatut());
        }

        if (visiteMaritime.getAd() == null) {
            throw new BusinessRuleException("Aucun AD à supprimer pour cette visite");
        }

        // Supprimer l'AD
        AD ad = visiteMaritime.getAd();
        visiteMaritime.setAd(null);
        visiteMaritime.setUpdatedBy(updatedBy);

        visiteMaritimeRepository.save(visiteMaritime);
        adRepository.delete(ad);

        addObservation(visiteMaritime, "Suppression de l'AD " + ad.getNumeroAd());

        log.info("AD supprimé de la visite {}", visiteId);

        return mapToDto(visiteMaritime);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto deleteDAP(Long visiteId, String updatedBy) {
        log.debug("Suppression DAP de la visite {}", visiteId);

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findByIdWithDetails(visiteId)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec ID: " + visiteId));

        // Vérifier l'accès à cette visite
        terminalPermissionService.validateVisiteAccess(visiteId, visiteMaritime.getTerminalId(), "suppression de DAP");

        if (visiteMaritime.getDap() == null) {
            throw new BusinessRuleException("Aucun DAP à supprimer pour cette visite");
        }

        // Vérifier que la visite n'est pas ACTIVEE
        if (visiteMaritime.getStatut() == StatutVisiteMaritime.ACTIVEE) {
            throw new BusinessRuleException("Impossible de supprimer le DAP d'une visite activée");
        }

        // Supprimer le DAP et revenir au statut PREVUE
        DAP dap = visiteMaritime.getDap();
        visiteMaritime.setDap(null);
        visiteMaritime.setStatut(StatutVisiteMaritime.PREVUE);
        visiteMaritime.setUpdatedBy(updatedBy);

        // Restaurer les données de l'AD
        if (visiteMaritime.getAd() != null) {
            AD ad = visiteMaritime.getAd();
            visiteMaritime.setNavireId(ad.getNavireId());
            visiteMaritime.setTerminalId(ad.getTerminalId());
            visiteMaritime.setAgentMaritimeId(ad.getAgentMaritimeId());
            visiteMaritime.setDateEta(ad.getDateEta());
            visiteMaritime.setTypeVisite(ad.getTypeVisite());
            visiteMaritime.setDateEtd(null);
        }

        visiteMaritimeRepository.save(visiteMaritime);
        dapRepository.delete(dap);

        addObservation(visiteMaritime, "Suppression du DAP " + dap.getNumeroDap() + ", retour au statut PREVUE");

        log.info("DAP supprimé de la visite {}, retour au statut PREVUE", visiteId);

        return mapToDto(visiteMaritime);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto updateAD(Long visiteId, CreateADRequest request, String updatedBy) {
        log.debug("Modification AD de la visite {}", visiteId);

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findByIdWithDetails(visiteId)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec ID: " + visiteId));

        // Vérifier l'accès à cette visite
        terminalPermissionService.validateVisiteAccess(visiteId, visiteMaritime.getTerminalId(), "modification d'AD");

        // Vérifier l'accès au nouveau terminal
        terminalPermissionService.validateTerminalAccess(request.getTerminalId(), "modification d'AD");

        // Vérifier la configuration des ports
        terminalPermissionService.validatePortConfiguration(
                request.getTypeVisite(),
                request.getPortChargementId(),
                request.getPortDechargementId(),
                "modification d'AD"
        );

        if (visiteMaritime.getAd() == null) {
            throw new BusinessRuleException("Aucun AD à modifier pour cette visite");
        }

        // Vérifier que la visite peut être modifiée
        if (visiteMaritime.getStatut() == StatutVisiteMaritime.CLOTUREE || visiteMaritime.getStatut() == StatutVisiteMaritime.ANNULEE) {
            throw new BusinessRuleException("Impossible de modifier l'AD d'une visite " + visiteMaritime.getStatut());
        }

        // Vérifier l'unicité du nouveau numéro AD
        if (!request.getNumeroAd().equals(visiteMaritime.getAd().getNumeroAd()) &&
                adRepository.existsByNumeroAd(request.getNumeroAd())) {
            throw new BusinessRuleException("Le numéro AD " + request.getNumeroAd() + " existe déjà");
        }

        // Validation des entités référencées
        validateReferencedEntities(
                request.getNavireId(),
                request.getTerminalId(),
                request.getAgentMaritimeId(),
                request.getPortChargementId(),
                request.getPortDechargementId()
        );

        // Mettre à jour l'AD
        AD ad = visiteMaritime.getAd();
        ad.setNumeroAd(request.getNumeroAd());
        ad.setNavireId(request.getNavireId());
        ad.setTerminalId(request.getTerminalId());
        ad.setAgentMaritimeId(request.getAgentMaritimeId());
        ad.setDateEta(request.getDateEta());
        ad.setTypeVisite(request.getTypeVisite());
        ad.setPortChargementId(request.getPortChargementId());
        ad.setPortDechargementId(request.getPortDechargementId());
        ad.setUpdatedBy(updatedBy);

        // Mettre à jour la visite maritime si pas de DAP
        if (visiteMaritime.getDap() == null) {
            visiteMaritime.setNavireId(request.getNavireId());
            visiteMaritime.setTerminalId(request.getTerminalId());
            visiteMaritime.setAgentMaritimeId(request.getAgentMaritimeId());
            visiteMaritime.setDateEta(request.getDateEta());
            visiteMaritime.setTypeVisite(request.getTypeVisite());
        }

        visiteMaritime.setUpdatedBy(updatedBy);

        adRepository.save(ad);
        VisiteMaritime updatedVisite = visiteMaritimeRepository.save(visiteMaritime);

        addObservation(visiteMaritime, "Modification de l'AD " + ad.getNumeroAd());

        log.info("AD modifié pour la visite {}", visiteId);

        return mapToDto(updatedVisite);
    }

    @Override
    @Transactional
    public VisiteMaritimeDto updateDAP(Long visiteId, CreateDAPRequest request, String updatedBy) {
        log.debug("Modification DAP de la visite {}", visiteId);

        VisiteMaritime visiteMaritime = visiteMaritimeRepository.findByIdWithDetails(visiteId)
                .orElseThrow(() -> new ResourceNotFoundException("Visite maritime non trouvée avec ID: " + visiteId));

        // Vérifier l'accès à cette visite
        terminalPermissionService.validateVisiteAccess(visiteId, visiteMaritime.getTerminalId(), "modification de DAP");

        // Vérifier l'accès au nouveau terminal
        terminalPermissionService.validateTerminalAccess(request.getTerminalId(), "modification de DAP");

        // Vérifier la configuration des ports
        terminalPermissionService.validatePortConfiguration(
                request.getTypeVisite(),
                request.getPortChargementId(),
                request.getPortDechargementId(),
                "modification de DAP"
        );

        if (visiteMaritime.getDap() == null) {
            throw new BusinessRuleException("Aucun DAP à modifier pour cette visite");
        }

        // Vérifier que la visite peut être modifiée
        if (visiteMaritime.getStatut() == StatutVisiteMaritime.CLOTUREE || visiteMaritime.getStatut() == StatutVisiteMaritime.ANNULEE) {
            throw new BusinessRuleException("Impossible de modifier le DAP d'une visite " + visiteMaritime.getStatut());
        }

        // Vérifier l'unicité du nouveau numéro DAP
        if (!request.getNumeroDap().equals(visiteMaritime.getDap().getNumeroDap()) &&
                dapRepository.existsByNumeroDap(request.getNumeroDap())) {
            throw new BusinessRuleException("Le numéro DAP " + request.getNumeroDap() + " existe déjà");
        }

        // Vérifier la cohérence avec l'AD si présent
        if (visiteMaritime.getAd() != null && !visiteMaritime.getAd().getTypeVisite().equals(request.getTypeVisite())) {
            throw new BusinessRuleException(String.format(
                    "Le type de visite du DAP (%s) doit correspondre à celui de l'AD (%s)",
                    request.getTypeVisite(), visiteMaritime.getAd().getTypeVisite()
            ));
        }

        // Validation des entités référencées
        validateReferencedEntities(
                request.getNavireId(),
                request.getTerminalId(),
                request.getAgentMaritimeId(),
                request.getPortChargementId(),
                request.getPortDechargementId()
        );

        // Mettre à jour le DAP
        DAP dap = visiteMaritime.getDap();
        dap.setNumeroDap(request.getNumeroDap());
        dap.setNavireId(request.getNavireId());
        dap.setTerminalId(request.getTerminalId());
        dap.setAgentMaritimeId(request.getAgentMaritimeId());
        dap.setDateEta(request.getDateEta());
        dap.setDateEtd(request.getDateEtd());
        dap.setTypeVisite(request.getTypeVisite());
        dap.setPortChargementId(request.getPortChargementId());
        dap.setPortDechargementId(request.getPortDechargementId());
        dap.setUpdatedBy(updatedBy);

        // Mettre à jour la visite maritime avec les infos du DAP
        visiteMaritime.setNavireId(request.getNavireId());
        visiteMaritime.setTerminalId(request.getTerminalId());
        visiteMaritime.setAgentMaritimeId(request.getAgentMaritimeId());
        visiteMaritime.setDateEta(request.getDateEta());
        visiteMaritime.setDateEtd(request.getDateEtd());
        visiteMaritime.setTypeVisite(request.getTypeVisite());
        visiteMaritime.setUpdatedBy(updatedBy);

        dapRepository.save(dap);
        VisiteMaritime updatedVisite = visiteMaritimeRepository.save(visiteMaritime);

        addObservation(visiteMaritime, "Modification du DAP " + dap.getNumeroDap());

        log.info("DAP modifié pour la visite {}", visiteId);

        return mapToDto(updatedVisite);
    }

    @Override
    @Transactional(readOnly = true)
    public VisiteMaritimeStatisticsDto getStatistics() {
        log.debug("Génération des statistiques des visites maritimes");

        VisiteMaritimeStatisticsDto stats = new VisiteMaritimeStatisticsDto();

        // Statistiques de base (filtrées selon les permissions)
        List<TerminalDto> accessibleTerminals = terminalPermissionService.getUserAccessibleTerminals();
        List<Long> accessibleTerminalIds = accessibleTerminals.stream()
                .map(TerminalDto::getId)
                .collect(Collectors.toList());

        if (accessibleTerminalIds.isEmpty()) {
            // Administrateur - toutes les statistiques
            stats.setTotalVisites(visiteMaritimeRepository.count());
            stats.setVisitesPrevues(visiteMaritimeRepository.countByStatut(StatutVisiteMaritime.PREVUE));
            stats.setVisitesValidees(visiteMaritimeRepository.countByStatut(StatutVisiteMaritime.VALIDEE));
            stats.setVisitesActivees(visiteMaritimeRepository.countByStatut(StatutVisiteMaritime.ACTIVEE));
            stats.setVisitesCloturees(visiteMaritimeRepository.countByStatut(StatutVisiteMaritime.CLOTUREE));
            stats.setVisitesAnnulees(visiteMaritimeRepository.countByStatut(StatutVisiteMaritime.ANNULEE));
        } else {
            // Opérateur - statistiques filtrées par terminaux accessibles
            List<VisiteMaritime> accessibleVisites = visiteMaritimeRepository.findAll().stream()
                    .filter(visite -> accessibleTerminalIds.contains(visite.getTerminalId()))
                    .collect(Collectors.toList());

            stats.setTotalVisites(accessibleVisites.size());
            stats.setVisitesPrevues(accessibleVisites.stream().mapToLong(v -> v.getStatut() == StatutVisiteMaritime.PREVUE ? 1 : 0).sum());
            stats.setVisitesValidees(accessibleVisites.stream().mapToLong(v -> v.getStatut() == StatutVisiteMaritime.VALIDEE ? 1 : 0).sum());
            stats.setVisitesActivees(accessibleVisites.stream().mapToLong(v -> v.getStatut() == StatutVisiteMaritime.ACTIVEE ? 1 : 0).sum());
            stats.setVisitesCloturees(accessibleVisites.stream().mapToLong(v -> v.getStatut() == StatutVisiteMaritime.CLOTUREE ? 1 : 0).sum());
            stats.setVisitesAnnulees(accessibleVisites.stream().mapToLong(v -> v.getStatut() == StatutVisiteMaritime.ANNULEE ? 1 : 0).sum());
        }

        stats.setTotalAD(adRepository.count());
        stats.setTotalDAP(dapRepository.count());

        // Statistiques complexes
        stats.setVisitesAvecADSeulement(visiteMaritimeRepository.countVisitesAvecADSeulement());
        stats.setVisitesAvecADEtDAP(visiteMaritimeRepository.countVisitesAvecADEtDAP());

        return stats;
    }

    // ===== MÉTHODES UTILITAIRES PRIVÉES =====

    /**
     * Validation des entités référencées
     */
    private void validateReferencedEntities(Long navireId, Long terminalId, Long agentMaritimeId,
                                            Long portChargementId, Long portDechargementId) {
        // Vérifier que le navire existe
        NavireDto navire = vesselServiceClient.getVesselById(navireId);
        if (navire == null) {
            throw new ResourceNotFoundException("Navire non trouvé avec ID: " + navireId);
        }

        // Vérifier que le terminal existe
        TerminalDto terminal = terminalServiceClient.getTerminalById(terminalId);
        if (terminal == null) {
            throw new ResourceNotFoundException("Terminal non trouvé avec ID: " + terminalId);
        }

        // Vérifier que l'agent maritime existe et est actif
        try {
            AgentMaritimeDto agentMaritime = agentMaritimeService.getAgentMaritimeById(agentMaritimeId);
            if (!agentMaritime.getActif()) {
                throw new BusinessRuleException("L'agent maritime avec ID: " + agentMaritimeId + " n'est pas actif");
            }
        } catch (ResourceNotFoundException e) {
            throw new ResourceNotFoundException("Agent maritime non trouvé avec ID: " + agentMaritimeId);
        }

        // Vérifier que le port de chargement existe
        PortDto portChargement = portServiceClient.getPortById(portChargementId);
        if (portChargement == null) {
            throw new ResourceNotFoundException("Port de chargement non trouvé avec ID: " + portChargementId);
        }

        // Vérifier que le port de déchargement existe
        PortDto portDechargement = portServiceClient.getPortById(portDechargementId);
        if (portDechargement == null) {
            throw new ResourceNotFoundException("Port de déchargement non trouvé avec ID: " + portDechargementId);
        }
    }

    /**
     * Ajoute une observation à la visite maritime
     */
    private void addObservation(VisiteMaritime visiteMaritime, String observation) {
        String newObservation = String.format("[%s] %s", LocalDateTime.now(), observation);

        if (visiteMaritime.getObservations() != null && !visiteMaritime.getObservations().isEmpty()) {
            visiteMaritime.setObservations(visiteMaritime.getObservations() + "\n" + newObservation);
        } else {
            visiteMaritime.setObservations(newObservation);
        }
    }

    /**
     * Mappe une entité VisiteMaritime vers son DTO avec enrichissement
     */
    private VisiteMaritimeDto mapToDto(VisiteMaritime visiteMaritime) {
        VisiteMaritimeDto dto = new VisiteMaritimeDto(visiteMaritime);

        // Enrichir avec les données des services externes
        if (visiteMaritime.getNavireId() != null) {
            NavireDto navire = vesselServiceClient.getVesselById(visiteMaritime.getNavireId());
            dto.setNavire(navire);
        }

        if (visiteMaritime.getTerminalId() != null) {
            TerminalDto terminal = terminalServiceClient.getTerminalById(visiteMaritime.getTerminalId());
            dto.setTerminal(terminal);
        }

        if (visiteMaritime.getAgentMaritimeId() != null) {
            try {
                AgentMaritimeDto agentMaritime = agentMaritimeService.getAgentMaritimeById(visiteMaritime.getAgentMaritimeId());
                dto.setAgentMaritime(agentMaritime);
            } catch (Exception e) {
                log.warn("Impossible de récupérer l'agent maritime {}: {}", visiteMaritime.getAgentMaritimeId(), e.getMessage());
            }
        }

        // Mapper AD avec enrichissement des ports
        if (visiteMaritime.getAd() != null) {
            ADDto adDto = new ADDto(visiteMaritime.getAd());
            adDto.setNavire(dto.getNavire());
            adDto.setTerminal(dto.getTerminal());
            adDto.setAgentMaritime(dto.getAgentMaritime());

            // Enrichir avec les ports pour l'AD
            if (visiteMaritime.getAd().getPortChargementId() != null) {
                PortDto portChargement = portServiceClient.getPortById(visiteMaritime.getAd().getPortChargementId());
                adDto.setPortChargement(portChargement);
            }

            if (visiteMaritime.getAd().getPortDechargementId() != null) {
                PortDto portDechargement = portServiceClient.getPortById(visiteMaritime.getAd().getPortDechargementId());
                adDto.setPortDechargement(portDechargement);
            }

            dto.setAd(adDto);
        }

        // Mapper DAP avec enrichissement des ports
        if (visiteMaritime.getDap() != null) {
            DAPDto dapDto = new DAPDto(visiteMaritime.getDap());
            dapDto.setNavire(dto.getNavire());
            dapDto.setTerminal(dto.getTerminal());
            dapDto.setAgentMaritime(dto.getAgentMaritime());

            // Enrichir avec les ports pour le DAP
            if (visiteMaritime.getDap().getPortChargementId() != null) {
                PortDto portChargement = portServiceClient.getPortById(visiteMaritime.getDap().getPortChargementId());
                dapDto.setPortChargement(portChargement);
            }

            if (visiteMaritime.getDap().getPortDechargementId() != null) {
                PortDto portDechargement = portServiceClient.getPortById(visiteMaritime.getDap().getPortDechargementId());
                dapDto.setPortDechargement(portDechargement);
            }

            dto.setDap(dapDto);
        }

        return dto;
    }
}