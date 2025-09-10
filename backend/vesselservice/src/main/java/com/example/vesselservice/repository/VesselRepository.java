package com.example.vesselservice.repository;

import com.example.vesselservice.entity.Vessel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * Repository pour la gestion des navires
 */
@Repository
public interface VesselRepository extends JpaRepository<Vessel, Long> {

    /**
     * Trouve un navire par son numéro LLOYD
     */
    Optional<Vessel> findByLloydNumber(String lloydNumber);

    /**
     * Vérifie si un navire existe avec le numéro LLOYD donné
     */
    boolean existsByLloydNumber(String lloydNumber);

    /**
     * Récupère tous les navires triés par nom
     */
    List<Vessel> findAllByOrderByNameAsc();

    /**
     * Recherche des navires par nom (recherche partielle)
     */
    @Query("SELECT v FROM Vessel v WHERE LOWER(v.name) LIKE LOWER(CONCAT('%', :name, '%'))")
    List<Vessel> findByNameContainingIgnoreCase(@Param("name") String name);

    /**
     * Trouve tous les navires créés par un utilisateur donné
     */
    List<Vessel> findByCreatedBy(String createdBy);

    /**
     * Trouve les navires par catégorie de taille
     */
    @Query("SELECT v FROM Vessel v WHERE " +
            "CASE " +
            "WHEN v.length < 100 THEN 'SMALL' " +
            "WHEN v.length < 200 THEN 'MEDIUM' " +
            "WHEN v.length < 300 THEN 'LARGE' " +
            "ELSE 'EXTRA_LARGE' " +
            "END = :category")
    List<Vessel> findBySizeCategory(@Param("category") String category);

    /**
     * Trouve les navires qui peuvent accoster avec un tirant d'eau donné
     */
    @Query("SELECT v FROM Vessel v WHERE v.maxDraft <= :maxDraft ORDER BY v.maxDraft DESC")
    List<Vessel> findVesselsCanDockWith(@Param("maxDraft") BigDecimal maxDraft);

    /**
     * Trouve les navires dans une plage de longueur
     */
    @Query("SELECT v FROM Vessel v WHERE v.length BETWEEN :minLength AND :maxLength ORDER BY v.length")
    List<Vessel> findByLengthBetween(@Param("minLength") BigDecimal minLength,
                                     @Param("maxLength") BigDecimal maxLength);

    /**
     * Compte les navires par catégorie de taille
     */
    @Query("SELECT " +
            "CASE " +
            "WHEN v.length < 100 THEN 'SMALL' " +
            "WHEN v.length < 200 THEN 'MEDIUM' " +
            "WHEN v.length < 300 THEN 'LARGE' " +
            "ELSE 'EXTRA_LARGE' " +
            "END as category, COUNT(v) " +
            "FROM Vessel v GROUP BY " +
            "CASE " +
            "WHEN v.length < 100 THEN 'SMALL' " +
            "WHEN v.length < 200 THEN 'MEDIUM' " +
            "WHEN v.length < 300 THEN 'LARGE' " +
            "ELSE 'EXTRA_LARGE' " +
            "END")
    List<Object[]> countBySizeCategory();

    /**
     * Recherche avancée de navires
     */
    @Query("SELECT v FROM Vessel v WHERE " +
            "(:name IS NULL OR LOWER(v.name) LIKE LOWER(CONCAT('%', :name, '%'))) AND " +
            "(:lloydNumber IS NULL OR LOWER(v.lloydNumber) LIKE LOWER(CONCAT('%', :lloydNumber, '%'))) AND " +
            "(:minLength IS NULL OR v.length >= :minLength) AND " +
            "(:maxLength IS NULL OR v.length <= :maxLength)")
    List<Vessel> searchVessels(@Param("name") String name,
                               @Param("lloydNumber") String lloydNumber,
                               @Param("minLength") BigDecimal minLength,
                               @Param("maxLength") BigDecimal maxLength);
}