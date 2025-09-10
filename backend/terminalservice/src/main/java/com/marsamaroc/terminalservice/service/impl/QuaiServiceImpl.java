package com.marsamaroc.terminalservice.service.impl;

import com.marsamaroc.terminalservice.dto.quai.CreateQuaiRequest;
import com.marsamaroc.terminalservice.dto.quai.QuaiDto;
import com.marsamaroc.terminalservice.dto.quai.UpdateQuaiRequest;
import com.marsamaroc.terminalservice.entity.Terminal;
import com.marsamaroc.terminalservice.entity.Quai;
import com.marsamaroc.terminalservice.exception.ResourceNotFoundException;
import com.marsamaroc.terminalservice.exception.DuplicateResourceException;
import com.marsamaroc.terminalservice.repository.TerminalRepository;
import com.marsamaroc.terminalservice.repository.QuaiRepository;
import com.marsamaroc.terminalservice.service.QuaiService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Implémentation du service de gestion des quais
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class QuaiServiceImpl implements QuaiService {

    private final QuaiRepository quaiRepository;
    private final TerminalRepository terminalRepository;

    @Override
    @Transactional(readOnly = true)
    public List<QuaiDto> getAllQuais() {
        log.info("Récupération de tous les quais");
        List<Quai> quais = quaiRepository.findAllByOrderByCodeAsc();
        return quais.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuaiDto> getQuaisByTerminalId(Long terminalId) {
        log.info("Récupération des quais du terminal avec l'ID: {}", terminalId);

        // Vérifier que le terminal existe
        if (!terminalRepository.existsById(terminalId)) {
            throw new ResourceNotFoundException("Terminal non trouvé avec l'ID: " + terminalId);
        }

        List<Quai> quais = quaiRepository.findByTerminalIdOrderByCodeAsc(terminalId);
        return quais.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public QuaiDto getQuaiById(Long id) {
        log.info("Récupération du quai avec l'ID: {}", id);
        Quai quai = quaiRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quai non trouvé avec l'ID: " + id));
        return convertToDto(quai);
    }

    @Override
    @Transactional(readOnly = true)
    public QuaiDto getQuaiByTerminalIdAndCode(Long terminalId, String code) {
        log.info("Récupération du quai avec le code: {} dans le terminal: {}", code, terminalId);
        Quai quai = quaiRepository.findByTerminalIdAndCode(terminalId, code)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Quai non trouvé avec le code: " + code + " dans le terminal: " + terminalId));
        return convertToDto(quai);
    }

    @Override
    public QuaiDto createQuai(Long terminalId, CreateQuaiRequest request) {
        log.info("Création d'un nouveau quai avec le code: {} dans le terminal: {}", request.getCode(), terminalId);

        // Vérifier que le terminal existe
        Terminal terminal = terminalRepository.findById(terminalId)
                .orElseThrow(() -> new ResourceNotFoundException("Terminal non trouvé avec l'ID: " + terminalId));

        // Vérifier si le quai existe déjà dans ce terminal
        if (quaiRepository.existsByTerminalIdAndCode(terminalId, request.getCode())) {
            throw new DuplicateResourceException("Un quai avec le code " + request.getCode() +
                    " existe déjà dans le terminal " + terminal.getCode());
        }

        // Créer l'entité
        Quai quai = new Quai();
        quai.setCode(request.getCode().toUpperCase());
        quai.setDesignation(request.getDesignation());
        quai.setTerminal(terminal);
        quai.setCreatedBy(getCurrentUsername());
        quai.setCreatedAt(LocalDateTime.now());

        // Sauvegarder
        Quai savedQuai = quaiRepository.save(quai);
        log.info("Quai créé avec succès: {}", savedQuai.getFullCode());

        return convertToDto(savedQuai);
    }

    @Override
    public QuaiDto updateQuai(Long id, UpdateQuaiRequest request) {
        log.info("Mise à jour du quai avec l'ID: {}", id);

        Quai quai = quaiRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quai non trouvé avec l'ID: " + id));

        // Mettre à jour les champs
        quai.setDesignation(request.getDesignation());
        quai.setUpdatedBy(getCurrentUsername());
        quai.setUpdatedAt(LocalDateTime.now());

        // Sauvegarder
        Quai updatedQuai = quaiRepository.save(quai);
        log.info("Quai mis à jour avec succès: {}", updatedQuai.getFullCode());

        return convertToDto(updatedQuai);
    }

    @Override
    public void deleteQuai(Long id) {
        log.info("Suppression du quai avec l'ID: {}", id);

        Quai quai = quaiRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quai non trouvé avec l'ID: " + id));

        // Vérifier qu'il n'y a pas de parcs associés
        if (!quai.getParcs().isEmpty()) {
            throw new IllegalStateException("Impossible de supprimer le quai " + quai.getFullCode() +
                    " car il contient " + quai.getParcs().size() + " parc(s)");
        }

        quaiRepository.delete(quai);
        log.info("Quai supprimé avec succès: {}", quai.getFullCode());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByTerminalIdAndCode(Long terminalId, String code) {
        return quaiRepository.existsByTerminalIdAndCode(terminalId, code);
    }

    /**
     * Convertit une entité Quai en DTO
     */
    private QuaiDto convertToDto(Quai quai) {
        QuaiDto dto = new QuaiDto();
        dto.setId(quai.getId());
        dto.setCode(quai.getCode());
        dto.setDesignation(quai.getDesignation());
        dto.setFullCode(quai.getFullCode());

        // Informations du terminal
        if (quai.getTerminal() != null) {
            dto.setTerminalId(quai.getTerminal().getId());
            dto.setTerminalCode(quai.getTerminal().getCode());
            dto.setTerminalDesignation(quai.getTerminal().getDesignation());
        }

        // Nombre de parcs
        dto.setNombreParcs(quai.getNombreParcs());

        // Traçabilité
        dto.setCreatedBy(quai.getCreatedBy());
        dto.setCreatedAt(quai.getCreatedAt());
        dto.setUpdatedBy(quai.getUpdatedBy());
        dto.setUpdatedAt(quai.getUpdatedAt());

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