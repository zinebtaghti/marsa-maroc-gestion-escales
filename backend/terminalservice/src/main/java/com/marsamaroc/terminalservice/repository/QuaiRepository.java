package com.marsamaroc.terminalservice.repository;

import com.marsamaroc.terminalservice.entity.Quai;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository pour la gestion des quais
 */
@Repository
public interface QuaiRepository extends JpaRepository<Quai, Long> {

    /**
     * Trouve tous les quais d'un terminal donné
     */
    List<Quai> findByTerminalIdOrderByCodeAsc(Long terminalId);

    /**
     * Trouve un quai par son code dans un terminal donné
     */
    Optional<Quai> findByTerminalIdAndCode(Long terminalId, String code);

    /**
     * Vérifie si un quai existe avec le code donné dans un terminal
     */
    boolean existsByTerminalIdAndCode(Long terminalId, String code);

    /**
     * Trouve tous les quais triés par code
     */
    List<Quai> findAllByOrderByCodeAsc();

    /**
     * Compte le nombre de quais dans un terminal
     */
    long countByTerminalId(Long terminalId);

    /**
     * Recherche des quais par désignation (recherche partielle)
     */
    @Query("SELECT q FROM Quai q WHERE LOWER(q.designation) LIKE LOWER(CONCAT('%', :designation, '%'))")
    List<Quai> findByDesignationContainingIgnoreCase(@Param("designation") String designation);

    /**
     * Trouve tous les quais avec le nombre de parcs
     */
    @Query("SELECT q FROM Quai q LEFT JOIN FETCH q.parcs WHERE q.terminal.id = :terminalId ORDER BY q.code")
    List<Quai> findByTerminalIdWithParcs(@Param("terminalId") Long terminalId);

    /**
     * Trouve tous les quais avec leurs informations complètes (terminal et parcs)
     */
    @Query("SELECT q FROM Quai q JOIN FETCH q.terminal t LEFT JOIN FETCH q.parcs ORDER BY t.code, q.code")
    List<Quai> findAllWithFullInfo();

    /**
     * Recherche par code (insensible à la casse)
     */
    Optional<Quai> findByCodeIgnoreCase(String code);

    /**
     * Vérifie l'existence d'un code (insensible à la casse)
     */
    boolean existsByCodeIgnoreCase(String code);
}