package com.marsamaroc.escaleservice.service.impl;

import com.marsamaroc.escaleservice.dto.*;
import com.marsamaroc.escaleservice.entity.Escale;
import com.marsamaroc.escaleservice.enums.StatutEscale;
import com.marsamaroc.escaleservice.exception.BusinessRuleException;
import com.marsamaroc.escaleservice.exception.InvalidStatusTransitionException;
import com.marsamaroc.escaleservice.exception.ResourceNotFoundException;
import com.marsamaroc.escaleservice.repository.EscaleRepository;
import com.marsamaroc.escaleservice.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class EscaleServiceImpl implements EscaleService {

    private final EscaleRepository escaleRepository;
    private final VesselServiceClient vesselServiceClient;
    private final TerminalServiceClient terminalServiceClient;
    private final NumeroGeneratorService numeroGeneratorService;

    @Override
    @Transactional(readOnly = true)
    public List<EscaleDto> getAllEscales() {
        log.debug("Récupération de toutes les escales");
        return escaleRepository.findAll()
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public EscaleDto getEscaleById(Long id) {
        log.debug("Récupération de l'escale avec ID: {}", id);
        Escale escale = escaleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec ID: " + id));
        return mapToDto(escale);
    }

    @Override
    @Transactional(readOnly = true)
    public EscaleDto getEscaleByNumero(String numero) {
        log.debug("Récupération de l'escale avec numéro: {}", numero);
        Escale escale = escaleRepository.findByNumero(numero)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec numéro: " + numero));
        return mapToDto(escale);
    }

    @Override
    @Transactional(readOnly = true)
    public List<EscaleDto> getEscalesByStatut(StatutEscale statut) {
        log.debug("Récupération des escales avec statut: {}", statut);
        return escaleRepository.findByStatut(statut)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<EscaleDto> getEscalesByNavire(Long navireId) {
        log.debug("Récupération des escales du navire: {}", navireId);
        return escaleRepository.findByNavireId(navireId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<EscaleDto> getEscalesByTerminal(Long terminalId) {
        log.debug("Récupération des escales du terminal: {}", terminalId);
        return escaleRepository.findByTerminalId(terminalId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<EscaleDto> getEscalesByDateRange(LocalDateTime debut, LocalDateTime fin) {
        log.debug("Récupération des escales entre {} et {}", debut, fin);
        return escaleRepository.findByDateArriveePrevueBetween(debut, fin)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public EscaleDto createEscale(CreateEscaleRequest request, String createdBy) {
        log.debug("Création d'une nouvelle escale: {}", request);

        // Vérifier que le navire existe
        NavireDto navire = vesselServiceClient.getVesselById(request.getNavireId());
        if (navire == null) {
            throw new ResourceNotFoundException("Navire non trouvé avec ID: " + request.getNavireId());
        }

        // Vérifier que le terminal existe
        TerminalDto terminal = terminalServiceClient.getTerminalById(request.getTerminalId());
        if (terminal == null) {
            throw new ResourceNotFoundException("Terminal non trouvé avec ID: " + request.getTerminalId());
        }

        // Générer le numéro d'escale
        String numero = numeroGeneratorService.generateNumero();

        Escale escale = new Escale();
        escale.setNumero(numero);
        escale.setNavireId(request.getNavireId());
        escale.setTerminalId(request.getTerminalId());
        escale.setDateArriveePrevue(request.getDateArriveePrevue());
        escale.setDateDepartPrevue(request.getDateDepartPrevue());
        escale.setDocumentAd(request.getDocumentAd());
        escale.setDocumentDap(request.getDocumentDap());
        escale.setObservations(request.getObservations());
        escale.setStatut(StatutEscale.PREVUE);
        escale.setCreatedBy(createdBy);

        Escale savedEscale = escaleRepository.save(escale);
        log.info("Escale créée avec succès: {} ({})", savedEscale.getId(), savedEscale.getNumero());

        return mapToDto(savedEscale);
    }

    @Override
    @Transactional
    public EscaleDto updateEscale(Long id, UpdateEscaleRequest request, String updatedBy) {
        log.debug("Mise à jour de l'escale avec ID: {}", id);

        Escale escale = escaleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec ID: " + id));

        // Vérifier que l'escale peut être modifiée
        if (escale.getStatut() == StatutEscale.CLOTUREE || escale.getStatut() == StatutEscale.ANNULEE) {
            throw new BusinessRuleException("Impossible de modifier une escale " + escale.getStatut().getDisplayName());
        }

        // Vérifier que le navire existe
        NavireDto navire = vesselServiceClient.getVesselById(request.getNavireId());
        if (navire == null) {
            throw new ResourceNotFoundException("Navire non trouvé avec ID: " + request.getNavireId());
        }

        // Vérifier que le terminal existe
        TerminalDto terminal = terminalServiceClient.getTerminalById(request.getTerminalId());
        if (terminal == null) {
            throw new ResourceNotFoundException("Terminal non trouvé avec ID: " + request.getTerminalId());
        }

        escale.setNavireId(request.getNavireId());
        escale.setTerminalId(request.getTerminalId());
        escale.setDateArriveePrevue(request.getDateArriveePrevue());
        escale.setDateDepartPrevue(request.getDateDepartPrevue());
        escale.setDateArriveeReelle(request.getDateArriveeReelle());
        escale.setDateDepartReelle(request.getDateDepartReelle());
        escale.setDocumentAd(request.getDocumentAd());
        escale.setDocumentDap(request.getDocumentDap());
        escale.setObservations(request.getObservations());
        escale.setUpdatedBy(updatedBy);

        Escale updatedEscale = escaleRepository.save(escale);
        log.info("Escale mise à jour avec succès: {}", updatedEscale.getId());

        return mapToDto(updatedEscale);
    }

    @Override
    @Transactional
    public EscaleDto changeStatus(Long id, ChangeStatusRequest request, String updatedBy) {
        log.debug("Changement de statut de l'escale {} vers {}", id, request.getNouveauStatut());

        Escale escale = escaleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec ID: " + id));

        // Vérifier que la transition est autorisée
        if (!escale.getStatut().canTransitionTo(request.getNouveauStatut())) {
            throw new InvalidStatusTransitionException(
                    "Transition non autorisée de " + escale.getStatut() + " vers " + request.getNouveauStatut()
            );
        }

        // Mettre à jour les dates selon le nouveau statut
        StatutEscale ancienStatut = escale.getStatut();
        escale.setStatut(request.getNouveauStatut());
        escale.setUpdatedBy(updatedBy);

        switch (request.getNouveauStatut()) {
            case ACTIVE:
                if (escale.getDateArriveeReelle() == null) {
                    escale.setDateArriveeReelle(LocalDateTime.now());
                }
                break;
            case CLOTUREE:
                if (escale.getDateDepartReelle() == null) {
                    escale.setDateDepartReelle(LocalDateTime.now());
                }
                break;
        }

        // Ajouter le motif aux observations si fourni
        if (request.getMotif() != null && !request.getMotif().trim().isEmpty()) {
            String nouvelleObservation = String.format("[%s] Changement de statut %s -> %s: %s",
                    LocalDateTime.now(), ancienStatut, request.getNouveauStatut(), request.getMotif());

            if (escale.getObservations() != null) {
                escale.setObservations(escale.getObservations() + "\n" + nouvelleObservation);
            } else {
                escale.setObservations(nouvelleObservation);
            }
        }

        Escale updatedEscale = escaleRepository.save(escale);
        log.info("Statut de l'escale {} changé vers {}", updatedEscale.getId(), request.getNouveauStatut());

        return mapToDto(updatedEscale);
    }

    @Override
    @Transactional
    public void deleteEscale(Long id) {
        log.debug("Suppression de l'escale avec ID: {}", id);

        Escale escale = escaleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Escale non trouvée avec ID: " + id));

        // Seules les escales prévues peuvent être supprimées
        if (escale.getStatut() != StatutEscale.PREVUE) {
            throw new BusinessRuleException("Seules les escales prévues peuvent être supprimées");
        }

        escaleRepository.deleteById(id);
        log.info("Escale supprimée avec succès: {}", id);
    }

    @Override
    @Transactional(readOnly = true)
    public EscaleStatisticsDto getStatistics() {
        log.debug("Génération des statistiques des escales");

        EscaleStatisticsDto stats = new EscaleStatisticsDto();
        stats.setTotalEscales(escaleRepository.count());
        stats.setEscalesPrevues(escaleRepository.countByStatut(StatutEscale.PREVUE));
        stats.setEscalesValidees(escaleRepository.countByStatut(StatutEscale.VALIDEE));
        stats.setEscalesActives(escaleRepository.countByStatut(StatutEscale.ACTIVE));
        stats.setEscalesCloturees(escaleRepository.countByStatut(StatutEscale.CLOTUREE));
        stats.setEscalesAnnulees(escaleRepository.countByStatut(StatutEscale.ANNULEE));

        return stats;
    }

    private EscaleDto mapToDto(Escale escale) {
        EscaleDto dto = new EscaleDto(escale);

        // Enrichir avec les données des autres services
        NavireDto navire = vesselServiceClient.getVesselById(escale.getNavireId());
        if (navire != null) {
            dto.setNavire(navire);
        }

        TerminalDto terminal = terminalServiceClient.getTerminalById(escale.getTerminalId());
        if (terminal != null) {
            dto.setTerminal(terminal);
        }

        return dto;
    }
}

