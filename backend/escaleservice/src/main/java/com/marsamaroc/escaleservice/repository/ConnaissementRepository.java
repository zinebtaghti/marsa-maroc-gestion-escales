package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.Connaissement;
import com.marsamaroc.escaleservice.enums.TypeContenant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConnaissementRepository extends JpaRepository<Connaissement, Long> {

    Optional<Connaissement> findByNumeroConnaissement(String numeroConnaissement);

    boolean existsByNumeroConnaissement(String numeroConnaissement);

    List<Connaissement> findByVisiteMaritimeId(Long visiteMaritimeId);

    List<Connaissement> findByVisiteMaritimeIdAndTypeContenant(Long visiteMaritimeId, TypeContenant typeContenant);

    List<Connaissement> findByNavireId(Long navireId);

    List<Connaissement> findByAgentMaritimeId(Long agentMaritimeId);

    List<Connaissement> findBySensTrafic(String sensTrafic);

    List<Connaissement> findByTypeContenant(TypeContenant typeContenant);

    @Query("SELECT c FROM Connaissement c WHERE c.visiteMaritimeId = :visiteMaritimeId ORDER BY c.createdAt DESC")
    List<Connaissement> findByVisiteMaritimeIdOrderByCreatedAt(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT COUNT(c) FROM Connaissement c WHERE c.visiteMaritimeId = :visiteMaritimeId")
    long countByVisiteMaritimeId(@Param("visiteMaritimeId") Long visiteMaritimeId);

    @Query("SELECT COUNT(c) FROM Connaissement c WHERE c.visiteMaritimeId = :visiteMaritimeId AND c.typeContenant = :typeContenant")
    long countByVisiteMaritimeIdAndTypeContenant(@Param("visiteMaritimeId") Long visiteMaritimeId, @Param("typeContenant") TypeContenant typeContenant);

    // Recherche avec jointures pour optimiser
    @Query("SELECT c FROM Connaissement c " +
            "LEFT JOIN FETCH c.conteneurs " +
            "LEFT JOIN FETCH c.roRos " +
            "LEFT JOIN FETCH c.divers " +
            "WHERE c.id = :id")
    Optional<Connaissement> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT c FROM Connaissement c " +
            "LEFT JOIN FETCH c.conteneurs " +
            "LEFT JOIN FETCH c.roRos " +
            "LEFT JOIN FETCH c.divers " +
            "WHERE c.visiteMaritimeId = :visiteMaritimeId " +
            "ORDER BY c.createdAt DESC")
    List<Connaissement> findByVisiteMaritimeIdWithDetails(@Param("visiteMaritimeId") Long visiteMaritimeId);
}