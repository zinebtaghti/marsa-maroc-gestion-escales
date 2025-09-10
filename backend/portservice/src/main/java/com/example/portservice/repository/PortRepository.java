package com.example.portservice.repository;

import com.example.portservice.entity.Port;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository pour la gestion des ports
 */
@Repository
public interface PortRepository extends JpaRepository<Port, Long> {

    /**
     * Trouve un port par son code unique
     */
    Optional<Port> findByCode(String code);

    /**
     * Vérifie si un port existe avec le code donné
     */
    boolean existsByCode(String code);

    /**
     * Récupère tous les ports triés par code
     */
    List<Port> findAllByOrderByCodeAsc();

    /**
     * Trouve tous les ports (renommé pour clarté)
     */
    @Query("SELECT p FROM Port p ORDER BY p.code")
    List<Port> findAllPorts();

    /**
     * Trouve un port par ID (méthode standard disponible via JpaRepository)
     * Cette méthode est redondante mais gardée pour compatibilité
     */
    @Query("SELECT p FROM Port p WHERE p.id = :id")
    Optional<Port> findPortById(@Param("id") Long id);

    /**
     * Trouve un port par code (méthode custom)
     */
    @Query("SELECT p FROM Port p WHERE p.code = :code")
    Optional<Port> findPortByCode(@Param("code") String code);

    /**
     * Recherche des ports par désignation (recherche partielle)
     */
    @Query("SELECT p FROM Port p WHERE LOWER(p.designation) LIKE LOWER(CONCAT('%', :designation, '%'))")
    List<Port> findByDesignationContainingIgnoreCase(@Param("designation") String designation);

    /**
     * Compte tous les ports (optionnel - count() existe déjà)
     */
    @Query("SELECT COUNT(p) FROM Port p")
    long countAllPorts();
}