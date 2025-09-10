package com.marsamaroc.terminalservice.repository;

import com.marsamaroc.terminalservice.entity.Parc;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository pour la gestion des parcs
 */
@Repository
public interface ParcRepository extends JpaRepository<Parc, Long> {

    /**
     * Trouve tous les parcs d'un quai donné
     */
    List<Parc> findByQuaiIdOrderByCodeAsc(Long quaiId);

    /**
     * Trouve un parc par son code dans un quai donné
     */
    Optional<Parc> findByQuaiIdAndCode(Long quaiId, String code);

    /**
     * Vérifie si un parc existe avec le code donné dans un quai
     */
    boolean existsByQuaiIdAndCode(Long quaiId, String code);

    /**
     * Trouve tous les parcs triés par code
     */
    List<Parc> findAllByOrderByCodeAsc();

    /**
     * Compte le nombre de parcs dans un quai
     */
    long countByQuaiId(Long quaiId);

    /**
     * Trouve tous les parcs d'un terminal donné (via les quais)
     */
    @Query("SELECT p FROM Parc p WHERE p.quai.terminal.id = :terminalId ORDER BY p.quai.code, p.code")
    List<Parc> findByTerminalId(@Param("terminalId") Long terminalId);

    /**
     * Recherche des parcs par désignation (recherche partielle)
     */
    @Query("SELECT p FROM Parc p WHERE LOWER(p.designation) LIKE LOWER(CONCAT('%', :designation, '%'))")
    List<Parc> findByDesignationContainingIgnoreCase(@Param("designation") String designation);

    /**
     * Trouve tous les parcs avec leurs informations complètes (quai et terminal)
     */
    @Query("SELECT p FROM Parc p JOIN FETCH p.quai q JOIN FETCH q.terminal ORDER BY q.terminal.code, q.code, p.code")
    List<Parc> findAllWithFullInfo();

    /**
     * Recherche par code (insensible à la casse)
     */
    Optional<Parc> findByCodeIgnoreCase(String code);

    /**
     * Vérifie l'existence d'un code (insensible à la casse)
     */
    boolean existsByCodeIgnoreCase(String code);

    /**
     * Compte le nombre total de parcs dans un terminal
     */
    @Query("SELECT COUNT(p) FROM Parc p WHERE p.quai.terminal.id = :terminalId")
    long countByTerminalId(@Param("terminalId") Long terminalId);

    /**
     * Statistiques des parcs par terminal
     */
    @Query("SELECT p.quai.terminal.id as terminalId, COUNT(p) as count FROM Parc p GROUP BY p.quai.terminal.id")
    List<Object[]> countParcsByTerminal();
}