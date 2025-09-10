package com.marsamaroc.terminalservice.repository;

import com.marsamaroc.terminalservice.entity.Terminal;
import com.marsamaroc.terminalservice.enums.TerminalStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public interface TerminalRepository extends JpaRepository<Terminal, Long> {

    // === MÉTHODES EXISTANTES (CONSERVÉES) ===
    Optional<Terminal> findByCode(String code);
    boolean existsByCode(String code);
    List<Terminal> findByPortId(Long portId);

    // 🔥 MÉTHODES MODIFIÉES: String au lieu d'enum CargoTypeCode
    List<Terminal> findByCargoTypeCode(String cargoTypeCode);
    List<Terminal> findByPortIdAndCargoTypeCode(Long portId, String cargoTypeCode);

    // === NOUVELLES MÉTHODES REQUISES ===

    /**
     * Recherche par code (insensible à la casse)
     */
    Optional<Terminal> findByCodeIgnoreCase(String code);

    /**
     * Vérifie l'existence d'un code (insensible à la casse)
     */
    boolean existsByCodeIgnoreCase(String code);

    /**
     * Vérifie l'existence d'un code en excluant un ID
     */
    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long excludeId);

    /**
     * Recherche par port avec tri
     */
    List<Terminal> findByPortIdOrderByDesignationAsc(Long portId);

    /**
     * 🔥 MÉTHODE CORRIGÉE: String au lieu d'enum
     * Recherche par type de cargo avec tri
     */
    List<Terminal> findByCargoTypeCodeOrderByDesignationAsc(String cargoTypeCode);

    /**
     * 🔥 MÉTHODE CORRIGÉE: String au lieu d'enum
     * Recherche par port et type de cargo avec tri
     */
    List<Terminal> findByPortIdAndCargoTypeCodeOrderByDesignationAsc(Long portId, String cargoTypeCode);

    /**
     * Recherche par statut avec tri
     */
    List<Terminal> findByStatutOrderByDesignationAsc(TerminalStatus statut);

    /**
     * 🔥 MÉTHODE CORRIGÉE: String au lieu d'enum
     * Recherche multicritères
     */
    @Query("SELECT t FROM Terminal t WHERE " +
            "(:portId IS NULL OR t.portId = :portId) AND " +
            "(:cargoType IS NULL OR t.cargoTypeCode = :cargoType) AND " +
            "(:status IS NULL OR t.statut = :status) AND " +
            "(:designation IS NULL OR LOWER(t.designation) LIKE LOWER(CONCAT('%', :designation, '%')) OR " +
            " LOWER(t.code) LIKE LOWER(CONCAT('%', :designation, '%')) OR " +
            " LOWER(t.description) LIKE LOWER(CONCAT('%', :designation, '%'))) " +
            "ORDER BY t.designation ASC")
    List<Terminal> searchTerminals(@Param("portId") Long portId,
                                   @Param("cargoType") String cargoType,
                                   @Param("status") TerminalStatus status,
                                   @Param("designation") String designation);

    /**
     * Statistiques par statut
     */
    @Query("SELECT t.statut as status, COUNT(t) as count FROM Terminal t GROUP BY t.statut")
    List<Object[]> countByStatusRaw();

    default Map<TerminalStatus, Long> countByStatus() {
        return countByStatusRaw().stream()
                .collect(java.util.stream.Collectors.toMap(
                        row -> (TerminalStatus) row[0],
                        row -> (Long) row[1]
                ));
    }

    /**
     * 🔥 MÉTHODE CORRIGÉE: String au lieu d'enum
     * Statistiques par type de cargo - Version String
     */
    @Query("SELECT t.cargoTypeCode as cargoType, COUNT(t) as count FROM Terminal t GROUP BY t.cargoTypeCode")
    List<Object[]> countByCargoTypeStringRaw();

    default Map<String, Long> countByCargoTypeString() {
        return countByCargoTypeStringRaw().stream()
                .collect(java.util.stream.Collectors.toMap(
                        row -> (String) row[0],
                        row -> (Long) row[1]
                ));
    }

    /**
     * 🔥 MÉTHODE DÉPRÉCIÉE: Gardée pour compatibilité mais utilise String en interne
     * @deprecated Utilisez countByCargoTypeString() à la place
     */
    @Deprecated
    default Map<String, Long> countByCargoType() {
        return countByCargoTypeString();
    }

    /**
     * Capacité moyenne
     */
    @Query("SELECT AVG(t.capaciteMaximale) FROM Terminal t")
    Double calculateAverageCapacity();

    /**
     * Capacité totale
     */
    @Query("SELECT SUM(t.capaciteMaximale) FROM Terminal t")
    Long calculateTotalCapacity();

    // === NOUVELLES MÉTHODES UTILITAIRES ===

    /**
     * 🔥 NOUVELLE MÉTHODE: Compte les terminaux par type de cargo spécifique
     */
    @Query("SELECT COUNT(t) FROM Terminal t WHERE t.cargoTypeCode = :cargoTypeCode")
    Long countByCargoTypeCode(@Param("cargoTypeCode") String cargoTypeCode);

    /**
     * 🔥 NOUVELLE MÉTHODE: Vérifie si des terminaux utilisent un type de cargo
     */
    boolean existsByCargoTypeCode(String cargoTypeCode);

    /**
     * 🔥 NOUVELLE MÉTHODE: Trouve tous les types de cargo utilisés
     */
    @Query("SELECT DISTINCT t.cargoTypeCode FROM Terminal t WHERE t.cargoTypeCode IS NOT NULL ORDER BY t.cargoTypeCode")
    List<String> findAllUsedCargoTypeCodes();

    /**
     * 🔥 NOUVELLE MÉTHODE: Recherche par liste de types de cargo
     */
    List<Terminal> findByCargoTypeCodeInOrderByDesignationAsc(List<String> cargoTypeCodes);

    /**
     * 🔥 NOUVELLE MÉTHODE: Statistiques détaillées par type de cargo
     */
    @Query("SELECT t.cargoTypeCode as cargoType, " +
            "COUNT(t) as totalTerminals, " +
            "AVG(t.capaciteMaximale) as averageCapacity, " +
            "SUM(t.capaciteMaximale) as totalCapacity " +
            "FROM Terminal t " +
            "WHERE t.cargoTypeCode IS NOT NULL " +
            "GROUP BY t.cargoTypeCode " +
            "ORDER BY t.cargoTypeCode")
    List<Object[]> getCargoTypeStatistics();
}