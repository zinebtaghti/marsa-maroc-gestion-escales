package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.Conteneur;
import com.marsamaroc.escaleservice.enums.EtatChargement;
import com.marsamaroc.escaleservice.enums.QuodISO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConteneurRepository extends JpaRepository<Conteneur, Long> {

    Optional<Conteneur> findByNumeroConteneur(String numeroConteneur);

    boolean existsByNumeroConteneur(String numeroConteneur);

    List<Conteneur> findByConnaissementId(Long connaissementId);

    List<Conteneur> findByQuodISO(QuodISO quodISO);

    List<Conteneur> findByEtatChargement(EtatChargement etatChargement);

    List<Conteneur> findByHorsGabarit(Boolean horsGabarit);

    @Query("SELECT c FROM Conteneur c WHERE c.connaissement.visiteMaritimeId = :visiteMaritimeId")
    List<Conteneur> findByVisiteMaritimeId(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT COUNT(c) FROM Conteneur c WHERE c.connaissement.id = :connaissementId")
    long countByConnaissementId(@Param("connaissementId") Long connaissementId);

    @Query("SELECT COUNT(c) FROM Conteneur c WHERE c.connaissement.visiteMaritimeId = :visiteMaritimeId")
    long countByVisiteMaritimeId(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT c FROM Conteneur c WHERE c.connaissement.id = :connaissementId ORDER BY c.createdAt DESC")
    List<Conteneur> findByConnaissementIdOrderByCreatedAt(@Param("connaissementId") Long connaissementId);
}
