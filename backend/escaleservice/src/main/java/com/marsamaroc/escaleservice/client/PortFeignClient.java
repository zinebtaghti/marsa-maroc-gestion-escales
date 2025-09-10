package com.marsamaroc.escaleservice.client;

import com.marsamaroc.escaleservice.config.FeignConfig;
import com.marsamaroc.escaleservice.dto.PortDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

@FeignClient(name = "port-service", url = "http://localhost:8082", configuration = FeignConfig.class)
public interface PortFeignClient {

    @GetMapping("/api/ports/{id}")
    PortDto getPortById(@PathVariable("id") Long id);

    @GetMapping("/api/ports")
    List<PortDto> getAllPorts();

    @GetMapping("/api/ports/code/{code}")
    PortDto getPortByCode(@PathVariable("code") String code);

    @GetMapping("/api/ports/exists/{code}")
    Boolean existsByCode(@PathVariable("code") String code);

    @GetMapping("/api/ports/search")
    List<PortDto> searchPorts(@RequestParam("designation") String designation);

    @GetMapping("/api/ports/country/{countryCode}")
    List<PortDto> getPortsByCountry(@PathVariable("countryCode") String countryCode);
}