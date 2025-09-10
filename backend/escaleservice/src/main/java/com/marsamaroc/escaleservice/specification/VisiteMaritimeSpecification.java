package com.marsamaroc.escaleservice.specification;

import com.marsamaroc.escaleservice.dto.VisiteMaritimeSearchCriteria;
import com.marsamaroc.escaleservice.entity.VisiteMaritime;
import com.marsamaroc.escaleservice.enums.StatutVisiteMaritime;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public class VisiteMaritimeSpecification {

    public static Specification<VisiteMaritime> withCriteria(VisiteMaritimeSearchCriteria criteria) {
        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (criteria.getNumeroVisite() != null && !criteria.getNumeroVisite().isEmpty()) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.get("numeroVisite")),
                        "%" + criteria.getNumeroVisite().toLowerCase() + "%"
                ));
            }

            if (criteria.getNumeroAd() != null && !criteria.getNumeroAd().isEmpty()) {
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(root.join("ad").get("numeroAd")),
                        "%" + criteria.getNumeroAd().toLowerCase() + "%"
                ));
            }

            if (criteria.getEtaDebut() != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(
                        root.get("dateEta"), criteria.getEtaDebut()
                ));
            }

            if (criteria.getEtaFin() != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(
                        root.get("dateEta"), criteria.getEtaFin()
                ));
            }

            if (criteria.getEtdDebut() != null) {
                predicates.add(criteriaBuilder.greaterThanOrEqualTo(
                        root.get("dateEtd"), criteria.getEtdDebut()
                ));
            }

            if (criteria.getEtdFin() != null) {
                predicates.add(criteriaBuilder.lessThanOrEqualTo(
                        root.get("dateEtd"), criteria.getEtdFin()
                ));
            }

            if (criteria.getStatuts() != null && !criteria.getStatuts().isEmpty()) {
                predicates.add(root.get("statut").in(criteria.getStatuts()));
            }

            if (criteria.getAgentMaritimeId() != null) {
                predicates.add(criteriaBuilder.equal(
                        root.get("agentMaritimeId"), criteria.getAgentMaritimeId()
                ));
            }

            if (criteria.getNavireId() != null) {
                predicates.add(criteriaBuilder.equal(
                        root.get("navireId"), criteria.getNavireId()
                ));
            }

            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
}