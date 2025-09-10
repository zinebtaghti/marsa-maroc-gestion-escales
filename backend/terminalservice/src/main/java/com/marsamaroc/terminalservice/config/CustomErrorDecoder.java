package com.marsamaroc.terminalservice.config;

import feign.Response;
import feign.codec.ErrorDecoder;
import lombok.extern.slf4j.Slf4j;
import com.marsamaroc.terminalservice.exception.ResourceNotFoundException;

@Slf4j
public class CustomErrorDecoder implements ErrorDecoder {

    private final ErrorDecoder defaultErrorDecoder = new Default();

    @Override
    public Exception decode(String methodKey, Response response) {
        log.error("🚨 Erreur Feign - Méthode: {}, Status: {}, Reason: {}",
                methodKey, response.status(), response.reason());

        switch (response.status()) {
            case 404:
                if (methodKey.contains("getPortById")) {
                    return new ResourceNotFoundException("Port non trouvé via Feign");
                }
                break;
            case 503:
                return new RuntimeException("Service temporairement indisponible");
        }

        return defaultErrorDecoder.decode(methodKey, response);
    }
}