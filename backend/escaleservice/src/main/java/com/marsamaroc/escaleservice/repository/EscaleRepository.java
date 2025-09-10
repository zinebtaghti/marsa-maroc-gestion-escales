package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.Escale;
import com.marsamaroc.escaleservice.enums.StatutEscale;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EscaleRepository extends JpaRepository<Escale, Long> {

    Optional<Escale> findByNumero(String numero);

    List<Escale> findByStatut(StatutEscale statut);

    List<Escale> findByNavireId(Long navireId);

    List<Escale> findByTerminalId(Long terminalId);

    List<Escale> findByNavireIdAndStatut(Long navireId, StatutEscale statut);

    List<Escale> findByTerminalIdAndStatut(Long terminalId, StatutEscale statut);

    List<Escale> findByDateArriveePrevueBetween(LocalDateTime debut, LocalDateTime fin);

    @Query("SELECT e FROM Escale e WHERE e.statut IN (:statuts)")
    List<Escale> findByStatutIn(@Param("statuts") List<StatutEscale> statuts);

    @Query("SELECT COUNT(e) FROM Escale e WHERE e.statut = :statut")
    long countByStatut(@Param("statut") StatutEscale statut);

    boolean existsByNumero(String numero);

    boolean existsByNumeroAndIdNot(String numero, Long id);
}
