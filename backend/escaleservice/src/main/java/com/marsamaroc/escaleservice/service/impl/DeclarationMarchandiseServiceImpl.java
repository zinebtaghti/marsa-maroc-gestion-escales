package com.marsamaroc.escaleservice.service.impl;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.entity.*;
import com.marsamaroc.escaleservice.enums.TypeContenant;
import com.marsamaroc.escaleservice.exception.BusinessRuleException;
import com.marsamaroc.escaleservice.exception.ResourceNotFoundException;
import com.marsamaroc.escaleservice.repository.*;
import com.marsamaroc.escaleservice.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DeclarationMarchandiseServiceImpl implements DeclarationMarchandiseService {

    private final ConnaissementRepository connaissementRepository;
    private final ConteneurRepository conteneurRepository;
    private final RoRoRepository roRoRepository;
    private final DiversRepository diversRepository;

    // Services externes
    private final VisiteMaritimeService visiteMaritimeService;
    private final VesselServiceClient vesselServiceClient;
    private final PortServiceClient portServiceClient;
    private final AgentMaritimeService agentMaritimeService;
    private final TerminalPermissionService terminalPermissionService;

    // ===== CONNAISSEMENT =====

    @Override
    @Transactional
    public ConnaissementDto createConnaissement(CreateConnaissementRequest request, String createdBy) {
        log.debug("Création connaissement: {}", request);

        // ✅ Validation des champs selon le type
        if (!request.isValid()) {
            throw new BusinessRuleException(request.getValidationMessage());
        }

        // Vérifier que la visite maritime existe et est accessible
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(request.getVisiteMaritimeId());

        // Vérifier l'accès via le service de permissions
        terminalPermissionService.validateVisiteAccess(
                request.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "création de connaissement"
        );

        // Vérifier l'unicité du numéro de connaissement
        if (connaissementRepository.existsByNumeroConnaissement(request.getNumeroConnaissement())) {
            throw new BusinessRuleException("Le numéro de connaissement " + request.getNumeroConnaissement() + " existe déjà");
        }

        // Créer l'entité connaissement
        Connaissement connaissement = new Connaissement();
        connaissement.setNumeroConnaissement(request.getNumeroConnaissement());
        connaissement.setVisiteMaritimeId(request.getVisiteMaritimeId());

        // Récupérer les données depuis la visite maritime
        connaissement.setNavireId(visiteMaritime.getNavireId());
        connaissement.setAgentMaritimeId(visiteMaritime.getAgentMaritimeId());
        connaissement.setSensTrafic(visiteMaritime.getTypeVisite().name());

        // Les ports dépendent du type de visite
        if (visiteMaritime.hasDAP()) {
            connaissement.setPortProvenanceId(visiteMaritime.getDap().getPortChargementId());
            connaissement.setPortDestinationId(visiteMaritime.getDap().getPortDechargementId());
        } else if (visiteMaritime.hasAD()) {
            connaissement.setPortProvenanceId(visiteMaritime.getAd().getPortChargementId());
            connaissement.setPortDestinationId(visiteMaritime.getAd().getPortDechargementId());
        }

        connaissement.setTypeContenant(request.getTypeContenant());

        // ✅ Affecter seulement le champ correspondant au type
        switch (request.getTypeContenant()) {
            case RORO -> {
                connaissement.setQuantiteUnite(request.getQuantiteUnite());
                connaissement.setTonnage(null);
                connaissement.setVolume(null);
            }
            case CONTENEUR -> {
                connaissement.setQuantiteUnite(null);
                connaissement.setTonnage(request.getTonnage());
                connaissement.setVolume(null);
            }
            case DIVERS -> {
                connaissement.setQuantiteUnite(null);
                connaissement.setTonnage(null);
                connaissement.setVolume(request.getVolume());
            }
        }

        connaissement.setCreatedBy(createdBy);

        Connaissement savedConnaissement = connaissementRepository.save(connaissement);

        log.info("Connaissement créé: {} pour visite {}", savedConnaissement.getId(), request.getVisiteMaritimeId());

        return mapConnaissementToDto(savedConnaissement);
    }

    @Override
    @Transactional
    public ConnaissementDto updateConnaissement(Long id, CreateConnaissementRequest request, String updatedBy) {
        log.debug("Mise à jour connaissement {}: {}", id, request);

        // ✅ Validation des champs selon le type
        if (!request.isValid()) {
            throw new BusinessRuleException(request.getValidationMessage());
        }

        Connaissement connaissement = connaissementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "modification de connaissement"
        );

        // Vérifier l'unicité du nouveau numéro si modifié
        if (!request.getNumeroConnaissement().equals(connaissement.getNumeroConnaissement()) &&
                connaissementRepository.existsByNumeroConnaissement(request.getNumeroConnaissement())) {
            throw new BusinessRuleException("Le numéro de connaissement " + request.getNumeroConnaissement() + " existe déjà");
        }

        // Mettre à jour
        connaissement.setNumeroConnaissement(request.getNumeroConnaissement());
        connaissement.setTypeContenant(request.getTypeContenant());

        // ✅ Affecter seulement le champ correspondant au type
        switch (request.getTypeContenant()) {
            case RORO -> {
                connaissement.setQuantiteUnite(request.getQuantiteUnite());
                connaissement.setTonnage(null);
                connaissement.setVolume(null);
            }
            case CONTENEUR -> {
                connaissement.setQuantiteUnite(null);
                connaissement.setTonnage(request.getTonnage());
                connaissement.setVolume(null);
            }
            case DIVERS -> {
                connaissement.setQuantiteUnite(null);
                connaissement.setTonnage(null);
                connaissement.setVolume(request.getVolume());
            }
        }

        connaissement.setUpdatedBy(updatedBy);

        Connaissement updatedConnaissement = connaissementRepository.save(connaissement);

        log.info("Connaissement mis à jour: {}", id);

        return mapConnaissementToDto(updatedConnaissement);
    }
    @Override
    @Transactional
    public void deleteConnaissement(Long id) {
        log.debug("Suppression connaissement: {}", id);

        Connaissement connaissement = connaissementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "suppression de connaissement"
        );

        // Vérifier qu'il n'y a pas de conteneurs/roro/divers associés
        long conteneurs = conteneurRepository.countByConnaissementId(id);
        long roRos = roRoRepository.countByConnaissementId(id);
        long divers = diversRepository.countByConnaissementId(id);

        if (conteneurs > 0 || roRos > 0 || divers > 0) {
            throw new BusinessRuleException("Impossible de supprimer le connaissement car il contient des éléments associés");
        }

        connaissementRepository.deleteById(id);

        log.info("Connaissement supprimé: {}", id);
    }

    @Override
    @Transactional(readOnly = true)
    public ConnaissementDto getConnaissementById(Long id) {
        log.debug("Récupération connaissement: {}", id);

        Connaissement connaissement = connaissementRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "consultation de connaissement"
        );

        return mapConnaissementToDto(connaissement);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ConnaissementDto> getConnaissementsByVisiteMaritimeId(Long visiteMaritimeId) {
        log.debug("Récupération connaissements pour visite: {}", visiteMaritimeId);

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(visiteMaritimeId);
        terminalPermissionService.validateVisiteAccess(
                visiteMaritimeId,
                visiteMaritime.getTerminalId(),
                "consultation des connaissements"
        );

        List<Connaissement> connaissements = connaissementRepository.findByVisiteMaritimeIdWithDetails(visiteMaritimeId);

        return connaissements.stream()
                .map(this::mapConnaissementToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ConnaissementDto> getConnaissementsByTypeContenant(Long visiteMaritimeId, TypeContenant typeContenant) {
        log.debug("Récupération connaissements type {} pour visite: {}", typeContenant, visiteMaritimeId);

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(visiteMaritimeId);
        terminalPermissionService.validateVisiteAccess(
                visiteMaritimeId,
                visiteMaritime.getTerminalId(),
                "consultation des connaissements par type"
        );

        List<Connaissement> connaissements = connaissementRepository.findByVisiteMaritimeIdAndTypeContenant(visiteMaritimeId, typeContenant);

        return connaissements.stream()
                .map(this::mapConnaissementToDto)
                .collect(Collectors.toList());
    }

    // ===== CONTENEUR =====

    @Override
    @Transactional
    public ConteneurDto createConteneur(CreateConteneurRequest request, String createdBy) {
        log.debug("Création conteneur: {}", request);

        // Vérifier que le connaissement existe et est de type CONTENEUR
        Connaissement connaissement = connaissementRepository.findById(request.getConnaissementId())
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + request.getConnaissementId()));

        if (connaissement.getTypeContenant() != TypeContenant.CONTENEUR) {
            throw new BusinessRuleException("Le connaissement doit être de type CONTENEUR");
        }

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "création de conteneur"
        );

        // Vérifier l'unicité du numéro de conteneur
        if (conteneurRepository.existsByNumeroConteneur(request.getNumeroConteneur())) {
            throw new BusinessRuleException("Le numéro de conteneur " + request.getNumeroConteneur() + " existe déjà");
        }

        // Créer l'entité conteneur
        Conteneur conteneur = new Conteneur();
        conteneur.setConnaissement(connaissement);
        conteneur.setNumeroConteneur(request.getNumeroConteneur());
        conteneur.setQuodISO(request.getQuodISO());
        conteneur.setHorsGabarit(request.getHorsGabarit());
        conteneur.setPart(request.getPart());
        conteneur.setNumeroScelle(request.getNumeroScelle());
        conteneur.setTare(request.getTare());
        conteneur.setPoidsBrut(request.getPoidsBrut());
        conteneur.setEtatChargement(request.getEtatChargement());

        // ✅ Seul le tonnage pour les conteneurs
        conteneur.setTonnage(request.getTonnage());

        // Copier les données du connaissement
        conteneur.setPortProvenanceId(connaissement.getPortProvenanceId());
        conteneur.setPortDestinationId(connaissement.getPortDestinationId());
        conteneur.setAgentMaritimeId(connaissement.getAgentMaritimeId());
        conteneur.setCreatedBy(createdBy);

        Conteneur savedConteneur = conteneurRepository.save(conteneur);

        log.info("Conteneur créé: {} pour connaissement {}", savedConteneur.getId(), request.getConnaissementId());

        return mapConteneurToDto(savedConteneur);
    }

    @Override
    @Transactional
    public ConteneurDto updateConteneur(Long id, CreateConteneurRequest request, String updatedBy) {
        log.debug("Mise à jour conteneur {}: {}", id, request);

        Conteneur conteneur = conteneurRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conteneur non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                conteneur.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                conteneur.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "modification de conteneur"
        );

        // Vérifier l'unicité du nouveau numéro si modifié
        if (!request.getNumeroConteneur().equals(conteneur.getNumeroConteneur()) &&
                conteneurRepository.existsByNumeroConteneur(request.getNumeroConteneur())) {
            throw new BusinessRuleException("Le numéro de conteneur " + request.getNumeroConteneur() + " existe déjà");
        }

        // Mettre à jour
        conteneur.setNumeroConteneur(request.getNumeroConteneur());
        conteneur.setQuodISO(request.getQuodISO());
        conteneur.setHorsGabarit(request.getHorsGabarit());
        conteneur.setPart(request.getPart());
        conteneur.setNumeroScelle(request.getNumeroScelle());
        conteneur.setTare(request.getTare());
        conteneur.setPoidsBrut(request.getPoidsBrut());
        conteneur.setEtatChargement(request.getEtatChargement());

        // ✅ AJOUT: Mise à jour du tonnage pour les conteneurs
        conteneur.setTonnage(request.getTonnage());

        conteneur.setUpdatedBy(updatedBy);

        Conteneur updatedConteneur = conteneurRepository.save(conteneur);

        log.info("Conteneur mis à jour: {}", id);

        return mapConteneurToDto(updatedConteneur);
    }
    @Override
    @Transactional
    public void deleteConteneur(Long id) {
        log.debug("Suppression conteneur: {}", id);

        Conteneur conteneur = conteneurRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conteneur non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                conteneur.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                conteneur.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "suppression de conteneur"
        );

        conteneurRepository.deleteById(id);

        log.info("Conteneur supprimé: {}", id);
    }

    @Override
    @Transactional(readOnly = true)
    public ConteneurDto getConteneurById(Long id) {
        log.debug("Récupération conteneur: {}", id);

        Conteneur conteneur = conteneurRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conteneur non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                conteneur.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                conteneur.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "consultation de conteneur"
        );

        return mapConteneurToDto(conteneur);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ConteneurDto> getConteneursByConnaissementId(Long connaissementId) {
        log.debug("Récupération conteneurs pour connaissement: {}", connaissementId);

        Connaissement connaissement = connaissementRepository.findById(connaissementId)
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + connaissementId));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "consultation des conteneurs"
        );

        List<Conteneur> conteneurs = conteneurRepository.findByConnaissementIdOrderByCreatedAt(connaissementId);

        return conteneurs.stream()
                .map(this::mapConteneurToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ConteneurDto> getConteneursByVisiteMaritimeId(Long visiteMaritimeId) {
        log.debug("Récupération conteneurs pour visite: {}", visiteMaritimeId);

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(visiteMaritimeId);
        terminalPermissionService.validateVisiteAccess(
                visiteMaritimeId,
                visiteMaritime.getTerminalId(),
                "consultation des conteneurs par visite"
        );

        List<Conteneur> conteneurs = conteneurRepository.findByVisiteMaritimeId(visiteMaritimeId);

        return conteneurs.stream()
                .map(this::mapConteneurToDto)
                .collect(Collectors.toList());
    }

    // ===== RORO =====

    @Override
    @Transactional
    public RoRoDto createRoRo(CreateRoRoRequest request, String createdBy) {
        log.debug("Création RoRo: {}", request);

        // Vérifier que le connaissement existe et est de type RORO
        Connaissement connaissement = connaissementRepository.findById(request.getConnaissementId())
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + request.getConnaissementId()));

        if (connaissement.getTypeContenant() != TypeContenant.RORO) {
            throw new BusinessRuleException("Le connaissement doit être de type RoRo");
        }

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "création de RoRo"
        );

        // Vérifier l'unicité du numéro VNM
        if (roRoRepository.existsByNumeroVNM(request.getNumeroVNM())) {
            throw new BusinessRuleException("Le numéro VNM " + request.getNumeroVNM() + " existe déjà");
        }

        // Créer l'entité RoRo
        RoRo roRo = new RoRo();
        roRo.setConnaissement(connaissement);
        roRo.setNumeroVNM(request.getNumeroVNM());
        roRo.setMarque(request.getMarque());
        roRo.setModele(request.getModele());
        roRo.setPoids(request.getPoids());

        // ✅ Seul nombreUnite pour les RoRo
        roRo.setNombreUnite(request.getNombreUnite());

        // Copier les données du connaissement
        roRo.setPortProvenanceId(connaissement.getPortProvenanceId());
        roRo.setPortDestinationId(connaissement.getPortDestinationId());
        roRo.setAgentMaritimeId(connaissement.getAgentMaritimeId());
        roRo.setCreatedBy(createdBy);

        RoRo savedRoRo = roRoRepository.save(roRo);

        log.info("RoRo créé: {} pour connaissement {}", savedRoRo.getId(), request.getConnaissementId());

        return mapRoRoToDto(savedRoRo);
    }
    @Override
    @Transactional
    public RoRoDto updateRoRo(Long id, CreateRoRoRequest request, String updatedBy) {
        log.debug("Mise à jour RoRo {}: {}", id, request);

        RoRo roRo = roRoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RoRo non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                roRo.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                roRo.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "modification de RoRo"
        );

        // Vérifier l'unicité du nouveau numéro VNM si modifié
        if (!request.getNumeroVNM().equals(roRo.getNumeroVNM()) &&
                roRoRepository.existsByNumeroVNM(request.getNumeroVNM())) {
            throw new BusinessRuleException("Le numéro VNM " + request.getNumeroVNM() + " existe déjà");
        }

        // Mettre à jour
        roRo.setNumeroVNM(request.getNumeroVNM());
        roRo.setMarque(request.getMarque());
        roRo.setModele(request.getModele());
        roRo.setPoids(request.getPoids());

        // ✅ AJOUT: Mise à jour du nombreUnite pour les RoRo
        roRo.setNombreUnite(request.getNombreUnite());

        roRo.setUpdatedBy(updatedBy);

        RoRo updatedRoRo = roRoRepository.save(roRo);

        log.info("RoRo mis à jour: {}", id);

        return mapRoRoToDto(updatedRoRo);
    }
    @Override
    @Transactional
    public void deleteRoRo(Long id) {
        log.debug("Suppression RoRo: {}", id);

        RoRo roRo = roRoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RoRo non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                roRo.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                roRo.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "suppression de RoRo"
        );

        roRoRepository.deleteById(id);

        log.info("RoRo supprimé: {}", id);
    }

    @Override
    @Transactional(readOnly = true)
    public RoRoDto getRoRoById(Long id) {
        log.debug("Récupération RoRo: {}", id);

        RoRo roRo = roRoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("RoRo non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                roRo.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                roRo.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "consultation de RoRo"
        );

        return mapRoRoToDto(roRo);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoRoDto> getRoRosByConnaissementId(Long connaissementId) {
        log.debug("Récupération RoRos pour connaissement: {}", connaissementId);

        Connaissement connaissement = connaissementRepository.findById(connaissementId)
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + connaissementId));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "consultation des RoRos"
        );

        List<RoRo> roRos = roRoRepository.findByConnaissementIdOrderByCreatedAt(connaissementId);

        return roRos.stream()
                .map(this::mapRoRoToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoRoDto> getRoRosByVisiteMaritimeId(Long visiteMaritimeId) {
        log.debug("Récupération RoRos pour visite: {}", visiteMaritimeId);

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(visiteMaritimeId);
        terminalPermissionService.validateVisiteAccess(
                visiteMaritimeId,
                visiteMaritime.getTerminalId(),
                "consultation des RoRos par visite"
        );

        List<RoRo> roRos = roRoRepository.findByVisiteMaritimeId(visiteMaritimeId);

        return roRos.stream()
                .map(this::mapRoRoToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctMarques() {
        log.debug("Récupération des marques distinctes");
        return roRoRepository.findDistinctMarques();
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctModelesByMarque(String marque) {
        log.debug("Récupération des modèles pour marque: {}", marque);
        return roRoRepository.findDistinctModelesByMarque(marque);
    }

    // ===== DIVERS =====

    @Override
    @Transactional
    public DiversDto createDivers(CreateDiversRequest request, String createdBy) {
        log.debug("Création Divers: {}", request);

        // Vérifier que le connaissement existe et est de type DIVERS
        Connaissement connaissement = connaissementRepository.findById(request.getConnaissementId())
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + request.getConnaissementId()));

        if (connaissement.getTypeContenant() != TypeContenant.DIVERS) {
            throw new BusinessRuleException("Le connaissement doit être de type Divers");
        }

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "création de marchandise diverses"
        );

        // Créer l'entité Divers
        Divers divers = new Divers();
        divers.setConnaissement(connaissement);
        divers.setCodeMarchandise(request.getCodeMarchandise());
        divers.setPoids(request.getPoids());
        divers.setNatureMarchandise(request.getNatureMarchandise());

        // ✅ Seul volume pour les marchandises diverses
        divers.setVolume(request.getVolume());

        // Copier les données du connaissement
        divers.setPortProvenanceId(connaissement.getPortProvenanceId());
        divers.setPortDestinationId(connaissement.getPortDestinationId());
        divers.setAgentMaritimeId(connaissement.getAgentMaritimeId());
        divers.setCreatedBy(createdBy);

        Divers savedDivers = diversRepository.save(divers);

        log.info("Divers créé: {} pour connaissement {}", savedDivers.getId(), request.getConnaissementId());

        return mapDiversToDto(savedDivers);
    }
    @Override
    @Transactional
    public DiversDto updateDivers(Long id, CreateDiversRequest request, String updatedBy) {
        log.debug("Mise à jour Divers {}: {}", id, request);

        Divers divers = diversRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Divers non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                divers.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                divers.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "modification de marchandise diverses"
        );

        // Mettre à jour
        divers.setCodeMarchandise(request.getCodeMarchandise());
        divers.setPoids(request.getPoids());
        divers.setNatureMarchandise(request.getNatureMarchandise());

        // ✅ CORRECTION: Seul le volume pour les marchandises diverses (suppression de nombreUnite)
        divers.setVolume(request.getVolume());

        divers.setUpdatedBy(updatedBy);

        Divers updatedDivers = diversRepository.save(divers);

        log.info("Divers mis à jour: {}", id);

        return mapDiversToDto(updatedDivers);
    }
    @Override
    @Transactional
    public void deleteDivers(Long id) {
        log.debug("Suppression Divers: {}", id);

        Divers divers = diversRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Divers non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                divers.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                divers.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "suppression de marchandise diverses"
        );

        diversRepository.deleteById(id);

        log.info("Divers supprimé: {}", id);
    }

    @Override
    @Transactional(readOnly = true)
    public DiversDto getDiversById(Long id) {
        log.debug("Récupération Divers: {}", id);

        Divers divers = diversRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Divers non trouvé avec ID: " + id));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(
                divers.getConnaissement().getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                divers.getConnaissement().getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "consultation de marchandise diverses"
        );

        return mapDiversToDto(divers);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DiversDto> getDiversByConnaissementId(Long connaissementId) {
        log.debug("Récupération Divers pour connaissement: {}", connaissementId);

        Connaissement connaissement = connaissementRepository.findById(connaissementId)
                .orElseThrow(() -> new ResourceNotFoundException("Connaissement non trouvé avec ID: " + connaissementId));

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(connaissement.getVisiteMaritimeId());
        terminalPermissionService.validateVisiteAccess(
                connaissement.getVisiteMaritimeId(),
                visiteMaritime.getTerminalId(),
                "consultation des marchandises diverses"
        );

        List<Divers> diversList = diversRepository.findByConnaissementIdOrderByCreatedAt(connaissementId);

        return diversList.stream()
                .map(this::mapDiversToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DiversDto> getDiversByVisiteMaritimeId(Long visiteMaritimeId) {
        log.debug("Récupération Divers pour visite: {}", visiteMaritimeId);

        // Vérifier l'accès
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(visiteMaritimeId);
        terminalPermissionService.validateVisiteAccess(
                visiteMaritimeId,
                visiteMaritime.getTerminalId(),
                "consultation des marchandises diverses par visite"
        );

        List<Divers> diversList = diversRepository.findByVisiteMaritimeId(visiteMaritimeId);

        return diversList.stream()
                .map(this::mapDiversToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctCodesMarchandise() {
        log.debug("Récupération des codes marchandise distincts");
        return diversRepository.findDistinctCodesMarchandise();
    }

    // ===== DÉCLARATION COMPLÈTE =====

    @Override
    @Transactional(readOnly = true)
    public DeclarationMarchandiseDto getDeclarationCompleteByVisiteMaritimeId(Long visiteMaritimeId) {
        log.debug("Récupération déclaration complète pour visite: {}", visiteMaritimeId);

        // Vérifier l'accès et récupérer la visite
        VisiteMaritimeDto visiteMaritime = visiteMaritimeService.getVisiteMaritimeById(visiteMaritimeId);
        terminalPermissionService.validateVisiteAccess(
                visiteMaritimeId,
                visiteMaritime.getTerminalId(),
                "consultation de la déclaration marchandise"
        );

        // Créer le DTO de déclaration
        DeclarationMarchandiseDto declaration = new DeclarationMarchandiseDto();

        // Informations de la visite maritime
        declaration.setVisiteMaritimeId(visiteMaritimeId);
        declaration.setNumeroVisite(visiteMaritime.getNumeroVisite());
        declaration.setNavire(visiteMaritime.getNavire());
        declaration.setAgentMaritime(visiteMaritime.getAgentMaritime());
        declaration.setSensTrafic(visiteMaritime.getTypeVisite().name());

        // Déterminer les ports selon DAP/AD
        if (visiteMaritime.hasDAP()) {
            declaration.setPortProvenance(visiteMaritime.getDap().getPortChargement());
            declaration.setPortDestination(visiteMaritime.getDap().getPortDechargement());
        } else if (visiteMaritime.hasAD()) {
            declaration.setPortProvenance(visiteMaritime.getAd().getPortChargement());
            declaration.setPortDestination(visiteMaritime.getAd().getPortDechargement());
        }

        // Récupérer tous les connaissements
        List<ConnaissementDto> allConnaissements = getConnaissementsByVisiteMaritimeId(visiteMaritimeId);
        declaration.setConnaissements(allConnaissements);

        // Grouper par type
        declaration.setConnaissementsConteneur(
                allConnaissements.stream()
                        .filter(c -> c.getTypeContenant() == TypeContenant.CONTENEUR)
                        .collect(Collectors.toList())
        );

        declaration.setConnaissementsRoRo(
                allConnaissements.stream()
                        .filter(c -> c.getTypeContenant() == TypeContenant.RORO)
                        .collect(Collectors.toList())
        );

        declaration.setConnaissementsDivers(
                allConnaissements.stream()
                        .filter(c -> c.getTypeContenant() == TypeContenant.DIVERS)
                        .collect(Collectors.toList())
        );

        // Calculer les statistiques
        declaration.setTotalConnaissements(allConnaissements.size());
        declaration.setTotalConteneurs((int) conteneurRepository.countByVisiteMaritimeId(visiteMaritimeId));
        declaration.setTotalRoRos((int) roRoRepository.countByVisiteMaritimeId(visiteMaritimeId));
        declaration.setTotalDivers((int) diversRepository.countByVisiteMaritimeId(visiteMaritimeId));

        return declaration;
    }

    // ===== MÉTHODES DE MAPPING =====

    private ConnaissementDto mapConnaissementToDto(Connaissement entity) {
        ConnaissementDto dto = new ConnaissementDto(entity);

        // Enrichir avec les données externes
        if (entity.getNavireId() != null) {
            dto.setNavire(vesselServiceClient.getVesselById(entity.getNavireId()));
        }

        if (entity.getAgentMaritimeId() != null) {
            try {
                dto.setAgentMaritime(agentMaritimeService.getAgentMaritimeById(entity.getAgentMaritimeId()));
            } catch (Exception e) {
                log.warn("Impossible de récupérer l'agent maritime {}: {}", entity.getAgentMaritimeId(), e.getMessage());
            }
        }

        if (entity.getPortProvenanceId() != null) {
            dto.setPortProvenance(portServiceClient.getPortById(entity.getPortProvenanceId()));
        }

        if (entity.getPortDestinationId() != null) {
            dto.setPortDestination(portServiceClient.getPortById(entity.getPortDestinationId()));
        }

        // Mapper les éléments associés
        if (entity.getConteneurs() != null) {
            dto.setConteneurs(entity.getConteneurs().stream()
                    .map(this::mapConteneurToDto)
                    .collect(Collectors.toList()));
        }

        if (entity.getRoRos() != null) {
            dto.setRoRos(entity.getRoRos().stream()
                    .map(this::mapRoRoToDto)
                    .collect(Collectors.toList()));
        }

        if (entity.getDivers() != null) {
            dto.setDivers(entity.getDivers().stream()
                    .map(this::mapDiversToDto)
                    .collect(Collectors.toList()));
        }

        return dto;
    }

    private ConteneurDto mapConteneurToDto(Conteneur entity) {
        ConteneurDto dto = new ConteneurDto(entity);

        // Enrichir avec les ports et agent maritime
        if (entity.getPortProvenanceId() != null) {
            dto.setPortProvenance(portServiceClient.getPortById(entity.getPortProvenanceId()));
        }

        if (entity.getPortDestinationId() != null) {
            dto.setPortDestination(portServiceClient.getPortById(entity.getPortDestinationId()));
        }

        if (entity.getAgentMaritimeId() != null) {
            try {
                dto.setAgentMaritime(agentMaritimeService.getAgentMaritimeById(entity.getAgentMaritimeId()));
            } catch (Exception e) {
                log.warn("Impossible de récupérer l'agent maritime {}: {}", entity.getAgentMaritimeId(), e.getMessage());
            }
        }

        return dto;
    }

    private RoRoDto mapRoRoToDto(RoRo entity) {
        RoRoDto dto = new RoRoDto(entity);

        // Enrichir avec les ports et agent maritime
        if (entity.getPortProvenanceId() != null) {
            dto.setPortProvenance(portServiceClient.getPortById(entity.getPortProvenanceId()));
        }

        if (entity.getPortDestinationId() != null) {
            dto.setPortDestination(portServiceClient.getPortById(entity.getPortDestinationId()));
        }

        if (entity.getAgentMaritimeId() != null) {
            try {
                dto.setAgentMaritime(agentMaritimeService.getAgentMaritimeById(entity.getAgentMaritimeId()));
            } catch (Exception e) {
                log.warn("Impossible de récupérer l'agent maritime {}: {}", entity.getAgentMaritimeId(), e.getMessage());
            }
        }

        return dto;
    }

    private DiversDto mapDiversToDto(Divers entity) {
        DiversDto dto = new DiversDto(entity);

        // Enrichir avec les ports et agent maritime
        if (entity.getPortProvenanceId() != null) {
            dto.setPortProvenance(portServiceClient.getPortById(entity.getPortProvenanceId()));
        }

        if (entity.getPortDestinationId() != null) {
            dto.setPortDestination(portServiceClient.getPortById(entity.getPortDestinationId()));
        }

        if (entity.getAgentMaritimeId() != null) {
            try {
                dto.setAgentMaritime(agentMaritimeService.getAgentMaritimeById(entity.getAgentMaritimeId()));
            } catch (Exception e) {
                log.warn("Impossible de récupérer l'agent maritime {}: {}", entity.getAgentMaritimeId(), e.getMessage());
            }
        }

        return dto;
    }
}
