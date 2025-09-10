package com.marsamaroc.terminalservice.client;

import com.marsamaroc.terminalservice.config.FeignConfig;
import com.marsamaroc.terminalservice.dto.PortDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

// 🔥 AJOUTEZ url = "http://localhost:8083"
@FeignClient(
        name = "port-service",
        url = "http://localhost:8082",  // ← CETTE LIGNE RÉSOUT LE PROBLÈME
        configuration = FeignConfig.class
)
public interface PortFeignClient {

    @GetMapping("/api/ports/{id}")
    PortDto getPortById(@PathVariable("id") Long id);
}