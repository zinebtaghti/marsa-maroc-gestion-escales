package com.marsamaroc.escaleservice.service.impl;
import com.marsamaroc.escaleservice.repository.EscaleRepository;
import com.marsamaroc.escaleservice.service.NumeroGeneratorService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
@Slf4j
public class NumeroGeneratorServiceImpl implements NumeroGeneratorService {

    private final EscaleRepository escaleRepository;

    @Override
    public String generateNumero() {
        String datePrefix = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));

        // Rechercher le dernier numéro du jour
        String pattern = datePrefix + "-%";
        long count = escaleRepository.count();

        // Générer un numéro incrémental
        int increment = 1;
        String numero;
        do {
            numero = String.format("%s-%03d", datePrefix, increment);
            increment++;
        } while (escaleRepository.existsByNumero(numero));

        log.debug("Numéro généré: {}", numero);
        return numero;
    }
}