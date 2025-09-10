package com.marsamaroc.terminalservice.service.impl;

import com.marsamaroc.terminalservice.dto.parc.CreateParcRequest;
import com.marsamaroc.terminalservice.dto.parc.ParcDto;
import com.marsamaroc.terminalservice.dto.parc.UpdateParcRequest;
import com.marsamaroc.terminalservice.entity.Quai;
import com.marsamaroc.terminalservice.entity.Parc;
import com.marsamaroc.terminalservice.exception.ResourceNotFoundException;
import com.marsamaroc.terminalservice.exception.DuplicateResourceException;
import com.marsamaroc.terminalservice.repository.QuaiRepository;
import com.marsamaroc.terminalservice.repository.ParcRepository;
import com.marsamaroc.terminalservice.service.ParcService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Implémentation du service de gestion des parcs
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ParcServiceImpl implements ParcService {

    private final ParcRepository parcRepository;
    private final QuaiRepository quaiRepository;

    @Override
    @Transactional(readOnly = true)
    public List<ParcDto> getAllParcs() {
        log.info("Récupération de tous les parcs");
        List<Parc> parcs = parcRepository.findAllByOrderByCodeAsc();
        return parcs.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ParcDto> getParcsByQuaiId(Long quaiId) {
        log.info("Récupération des parcs du quai avec l'ID: {}", quaiId);

        // Vérifier que le quai existe
        if (!quaiRepository.existsById(quaiId)) {
            throw new ResourceNotFoundException("Quai non trouvé avec l'ID: " + quaiId);
        }

        List<Parc> parcs = parcRepository.findByQuaiIdOrderByCodeAsc(quaiId);
        return parcs.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ParcDto> getParcsByTerminalId(Long terminalId) {
        log.info("Récupération des parcs du terminal avec l'ID: {}", terminalId);
        List<Parc> parcs = parcRepository.findByTerminalId(terminalId);
        return parcs.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ParcDto getParcById(Long id) {
        log.info("Récupération du parc avec l'ID: {}", id);
        Parc parc = parcRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parc non trouvé avec l'ID: " + id));
        return convertToDto(parc);
    }

    @Override
    @Transactional(readOnly = true)
    public ParcDto getParcByQuaiIdAndCode(Long quaiId, String code) {
        log.info("Récupération du parc avec le code: {} dans le quai: {}", code, quaiId);
        Parc parc = parcRepository.findByQuaiIdAndCode(quaiId, code)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Parc non trouvé avec le code: " + code + " dans le quai: " + quaiId));
        return convertToDto(parc);
    }

    @Override
    public ParcDto createParc(Long quaiId, CreateParcRequest request) {
        log.info("Création d'un nouveau parc avec le code: {} dans le quai: {}", request.getCode(), quaiId);

        // Vérifier que le quai existe
        Quai quai = quaiRepository.findById(quaiId)
                .orElseThrow(() -> new ResourceNotFoundException("Quai non trouvé avec l'ID: " + quaiId));

        // Vérifier si le parc existe déjà dans ce quai
        if (parcRepository.existsByQuaiIdAndCode(quaiId, request.getCode())) {
            throw new DuplicateResourceException("Un parc avec le code " + request.getCode() +
                    " existe déjà dans le quai " + quai.getCode());
        }

        // Créer l'entité
        Parc parc = new Parc();
        parc.setCode(request.getCode().toUpperCase());
        parc.setDesignation(request.getDesignation());
        parc.setQuai(quai);
        parc.setCreatedBy(getCurrentUsername());
        parc.setCreatedAt(LocalDateTime.now());

        // Sauvegarder
        Parc savedParc = parcRepository.save(parc);
        log.info("Parc créé avec succès: {}", savedParc.getFullCode());

        return convertToDto(savedParc);
    }

    @Override
    public ParcDto updateParc(Long id, UpdateParcRequest request) {
        log.info("Mise à jour du parc avec l'ID: {}", id);

        Parc parc = parcRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parc non trouvé avec l'ID: " + id));

        // Mettre à jour les champs
        parc.setDesignation(request.getDesignation());
        parc.setUpdatedBy(getCurrentUsername());
        parc.setUpdatedAt(LocalDateTime.now());

        // Sauvegarder
        Parc updatedParc = parcRepository.save(parc);
        log.info("Parc mis à jour avec succès: {}", updatedParc.getFullCode());

        return convertToDto(updatedParc);
    }

    @Override
    public void deleteParc(Long id) {
        log.info("Suppression du parc avec l'ID: {}", id);

        Parc parc = parcRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parc non trouvé avec l'ID: " + id));

        parcRepository.delete(parc);
        log.info("Parc supprimé avec succès: {}", parc.getFullCode());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByQuaiIdAndCode(Long quaiId, String code) {
        return parcRepository.existsByQuaiIdAndCode(quaiId, code);
    }

    /**
     * Convertit une entité Parc en DTO
     */
    private ParcDto convertToDto(Parc parc) {
        ParcDto dto = new ParcDto();
        dto.setId(parc.getId());
        dto.setCode(parc.getCode());
        dto.setDesignation(parc.getDesignation());
        dto.setFullCode(parc.getFullCode());

        // Informations du quai
        if (parc.getQuai() != null) {
            dto.setQuaiId(parc.getQuai().getId());
            dto.setQuaiCode(parc.getQuai().getCode());
            dto.setQuaiDesignation(parc.getQuai().getDesignation());

            // Informations du terminal
            if (parc.getQuai().getTerminal() != null) {
                dto.setTerminalId(parc.getQuai().getTerminal().getId());
                dto.setTerminalCode(parc.getQuai().getTerminal().getCode());
                dto.setTerminalDesignation(parc.getQuai().getTerminal().getDesignation());
            }
        }

        // Traçabilité
        dto.setCreatedBy(parc.getCreatedBy());
        dto.setCreatedAt(parc.getCreatedAt());
        dto.setUpdatedBy(parc.getUpdatedBy());
        dto.setUpdatedAt(parc.getUpdatedAt());

        return dto;
    }

    /**
     * Récupère le nom d'utilisateur actuel depuis le contexte de sécurité
     */
    private String getCurrentUsername() {
        try {
            return SecurityContextHolder.getContext().getAuthentication().getName();
        } catch (Exception e) {
            log.warn("Impossible de récupérer le nom d'utilisateur actuel, utilisation de 'system'");
            return "system";
        }
    }
}