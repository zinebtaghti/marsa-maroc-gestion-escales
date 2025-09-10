package com.marsamaroc.escaleservice.repository;


import com.marsamaroc.escaleservice.entity.AD;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ADRepository extends JpaRepository<AD, Long> {

    Optional<AD> findByNumeroAd(String numeroAd);

    boolean existsByNumeroAd(String numeroAd);

    List<AD> findByNavireId(Long navireId);

    List<AD> findByTerminalId(Long terminalId);

    List<AD> findByAgentMaritimeId(Long agentMaritimeId);

    List<AD> findByDateEtaBetween(LocalDateTime debut, LocalDateTime fin);

    List<AD> findByCreatedBy(String createdBy);
}