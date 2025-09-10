package com.marsamaroc.escaleservice.repository;

import com.marsamaroc.escaleservice.entity.DAP;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface DAPRepository extends JpaRepository<DAP, Long> {

    Optional<DAP> findByNumeroDap(String numeroDap);

    boolean existsByNumeroDap(String numeroDap);

    List<DAP> findByNavireId(Long navireId);

    List<DAP> findByTerminalId(Long terminalId);

    List<DAP> findByAgentMaritimeId(Long agentMaritimeId);

    List<DAP> findByDateEtaBetween(LocalDateTime debut, LocalDateTime fin);

    List<DAP> findByDateEtdBetween(LocalDateTime debut, LocalDateTime fin);

    List<DAP> findByCreatedBy(String createdBy);
}