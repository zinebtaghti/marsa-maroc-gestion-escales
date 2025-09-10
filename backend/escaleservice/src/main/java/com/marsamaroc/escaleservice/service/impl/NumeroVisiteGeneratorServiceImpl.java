package com.marsamaroc.escaleservice.service.impl;

import com.marsamaroc.escaleservice.repository.VisiteMaritimeRepository;
import com.marsamaroc.escaleservice.service.NumeroVisiteGeneratorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
@Slf4j
public class NumeroVisiteGeneratorServiceImpl implements NumeroVisiteGeneratorService {

    private final VisiteMaritimeRepository visiteMaritimeRepository;

    @Override
    public String generateNumeroVisite() {
        LocalDate now = LocalDate.now();
        String year = now.format(DateTimeFormatter.ofPattern("yyyy"));
        String month = now.format(DateTimeFormatter.ofPattern("MM"));

        // Rechercher le dernier numéro du mois
        String prefix = year + month;

        // Compter les visites existantes du mois
        long count = visiteMaritimeRepository.countByNumeroVisiteStartingWith(prefix);

        // Générer le numéro séquentiel sur 3 chiffres
        String sequential = String.format("%03d", count + 1);

        String numeroVisite = prefix + sequential;

        // Vérifier l'unicité (au cas où)
        while (visiteMaritimeRepository.existsByNumeroVisite(numeroVisite)) {
            count++;
            sequential = String.format("%03d", count + 1);
            numeroVisite = prefix + sequential;
        }

        log.debug("Numéro de visite généré: {}", numeroVisite);
        return numeroVisite;
    }
}