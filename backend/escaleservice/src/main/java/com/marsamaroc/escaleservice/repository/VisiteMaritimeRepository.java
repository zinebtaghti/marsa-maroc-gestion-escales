package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.VisiteMaritime;
import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface VisiteMaritimeRepository extends JpaRepository<VisiteMaritime, Long>, JpaSpecificationExecutor<VisiteMaritime> {

    Optional<VisiteMaritime> findByNumeroVisite(String numeroVisite);

    List<VisiteMaritime> findByStatut(StatutVisiteMaritime statut);

    List<VisiteMaritime> findByNavireId(Long navireId);

    List<VisiteMaritime> findByTerminalId(Long terminalId);

    List<VisiteMaritime> findByAgentMaritimeId(Long agentMaritimeId);

    List<VisiteMaritime> findByStatutIn(List<StatutVisiteMaritime> statuts);

    List<VisiteMaritime> findByDateEtaBetween(LocalDateTime debut, LocalDateTime fin);

    List<VisiteMaritime> findByDateEtdBetween(LocalDateTime debut, LocalDateTime fin);

    @Query("SELECT COUNT(v) FROM VisiteMaritime v WHERE v.statut = :statut")
    long countByStatut(@Param("statut") StatutVisiteMaritime statut);

    @Query("SELECT COUNT(v) FROM VisiteMaritime v WHERE v.numeroVisite LIKE :prefix%")
    long countByNumeroVisiteStartingWith(@Param("prefix") String prefix);

    boolean existsByNumeroVisite(String numeroVisite);

    // Recherche complexe par AD
    @Query("SELECT v FROM VisiteMaritime v WHERE v.ad.numeroAd = :numeroAd")
    Optional<VisiteMaritime> findByAdNumeroAd(@Param("numeroAd") String numeroAd);

    // Recherche avec jointures pour optimiser les requêtes
    @Query("SELECT v FROM VisiteMaritime v " +
            "LEFT JOIN FETCH v.ad " +
            "LEFT JOIN FETCH v.dap " +
            "WHERE v.id = :id")
    Optional<VisiteMaritime> findByIdWithDetails(@Param("id") Long id);
    @Query("SELECT COUNT(v) FROM VisiteMaritime v WHERE v.ad IS NOT NULL AND v.dap IS NULL")
    long countVisitesAvecADSeulement();

    @Query("SELECT COUNT(v) FROM VisiteMaritime v WHERE v.ad IS NOT NULL AND v.dap IS NOT NULL")
    long countVisitesAvecADEtDAP();
}