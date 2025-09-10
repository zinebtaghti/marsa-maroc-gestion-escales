package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.AgentMaritime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AgentMaritimeRepository extends JpaRepository<AgentMaritime, Long> {

    Optional<AgentMaritime> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Long id);

    List<AgentMaritime> findByActifTrue();

    List<AgentMaritime> findByActif(Boolean actif);

    @Query("SELECT a FROM AgentMaritime a WHERE " +
            "LOWER(a.nom) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(a.code) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(a.email) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<AgentMaritime> searchByQuery(@Param("query") String query);

    List<AgentMaritime> findByVille(String ville);

    long countByActif(Boolean actif);
}