package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.Divers;
import com.marsamaroc.escaleservice.enums.NatureMarchandise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DiversRepository extends JpaRepository<Divers, Long> {

    List<Divers> findByConnaissementId(Long connaissementId);

    List<Divers> findByCodeMarchandise(String codeMarchandise);

    List<Divers> findByNatureMarchandise(NatureMarchandise natureMarchandise);

    @Query("SELECT d FROM Divers d WHERE d.connaissement.visiteMaritimeId = :visiteMaritimeId")
    List<Divers> findByVisiteMaritimeId(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT COUNT(d) FROM Divers d WHERE d.connaissement.id = :connaissementId")
    long countByConnaissementId(@Param("connaissementId") Long connaissementId);

    @Query("SELECT COUNT(d) FROM Divers d WHERE d.connaissement.visiteMaritimeId = :visiteMaritimeId")
    long countByVisiteMaritimeId(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT d FROM Divers d WHERE d.connaissement.id = :connaissementId ORDER BY d.createdAt DESC")
    List<Divers> findByConnaissementIdOrderByCreatedAt(@Param("connaissementId") Long connaissementId);

    @Query("SELECT COUNT(d) FROM Divers d WHERE d.natureMarchandise = :nature")
    long countByNatureMarchandise(@Param("nature") NatureMarchandise nature);

    @Query("SELECT DISTINCT d.codeMarchandise FROM Divers d ORDER BY d.codeMarchandise")
    List<String> findDistinctCodesMarchandise();
}