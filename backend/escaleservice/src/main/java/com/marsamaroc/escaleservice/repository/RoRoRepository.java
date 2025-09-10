package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.RoRo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoRoRepository extends JpaRepository<RoRo, Long> {

    Optional<RoRo> findByNumeroVNM(String numeroVNM);

    boolean existsByNumeroVNM(String numeroVNM);

    List<RoRo> findByConnaissementId(Long connaissementId);

    List<RoRo> findByMarque(String marque);

    List<RoRo> findByMarqueAndModele(String marque, String modele);

    @Query("SELECT r FROM RoRo r WHERE r.connaissement.visiteMaritimeId = :visiteMaritimeId")
    List<RoRo> findByVisiteMaritimeId(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT COUNT(r) FROM RoRo r WHERE r.connaissement.id = :connaissementId")
    long countByConnaissementId(@Param("connaissementId") Long connaissementId);

    @Query("SELECT COUNT(r) FROM RoRo r WHERE r.connaissement.visiteMaritimeId = :visiteMaritimeId")
    long countByVisiteMaritimeId(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT r FROM RoRo r WHERE r.connaissement.id = :connaissementId ORDER BY r.createdAt DESC")
    List<RoRo> findByConnaissementIdOrderByCreatedAt(@Param("connaissementId") Long connaissementId);

    @Query("SELECT DISTINCT r.marque FROM RoRo r ORDER BY r.marque")
    List<String> findDistinctMarques();

    @Query("SELECT DISTINCT r.modele FROM RoRo r WHERE r.marque = :marque ORDER BY r.modele")
    List<String> findDistinctModelesByMarque(@Param("marque") String marque);
}