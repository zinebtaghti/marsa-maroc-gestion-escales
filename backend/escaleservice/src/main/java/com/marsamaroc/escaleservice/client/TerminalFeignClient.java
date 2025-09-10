package com.marsamaroc.escaleservice.client;

import com.marsamaroc.escaleservice.config.FeignConfig;
import com.marsamaroc.escaleservice.dto.TerminalDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "terminal-service", url = "http://localhost:8084", configuration = FeignConfig.class)
public interface TerminalFeignClient {

    @GetMapping("/api/terminals/{id}")
    TerminalDto getTerminalById(@PathVariable("id") Long id);

    @GetMapping("/api/terminals")
    List<TerminalDto> getAllTerminals();

    @GetMapping("/api/terminals/port/{portId}")
    List<TerminalDto> getTerminalsByPortId(@PathVariable("portId") Long portId);
}