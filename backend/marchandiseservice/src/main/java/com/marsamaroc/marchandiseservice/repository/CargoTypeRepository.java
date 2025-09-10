package com.marsamaroc.marchandiseservice.repository;

import com.marsamaroc.marchandiseservice.entity.CargoType;
import com.marsamaroc.marchandiseservice.enums.CargoTypeCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CargoTypeRepository extends JpaRepository<CargoType, Long> {

    Optional<CargoType> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Long id);
    @Query("SELECT ct FROM CargoType ct WHERE ct.isActive = true ORDER BY ct.designation")
    Optional<CargoType> findAllActive();

    /**
     * Compte le nombre de types de cargaison avec un code donné
     */
    @Query("SELECT COUNT(ct) FROM CargoType ct WHERE UPPER(ct.code) = UPPER(:code)")
    long countByCodeIgnoreCase(@Param("code") String code);

    /**
     * Compte le nombre de types de cargaison avec un code donné, en excluant un ID
     */
    @Query("SELECT COUNT(ct) FROM CargoType ct WHERE UPPER(ct.code) = UPPER(:code) AND ct.id != :excludeId")
    long countByCodeIgnoreCaseAndIdNot(@Param("code") String code, @Param("excludeId") Long excludeId);
}
