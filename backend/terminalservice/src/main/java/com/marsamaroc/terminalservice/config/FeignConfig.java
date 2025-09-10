package com.marsamaroc.terminalservice.config;

import feign.Logger;
import feign.Request;
import feign.RequestInterceptor;
import feign.Retryer;
import feign.codec.ErrorDecoder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FeignConfig {

    @Bean
    public Logger.Level feignLoggerLevel() {
        return Logger.Level.FULL; // Pour debug - mettre BASIC en prod
    }

    @Bean
    public Request.Options requestOptions() {
        return new Request.Options(
                10000, // connectTimeout (10 secondes)
                60000  // readTimeout (60 secondes)
        );
    }

    @Bean
    public Retryer retryer() {
        return new Retryer.Default(100, 1000, 3); // 3 tentatives
    }

    @Bean
    public ErrorDecoder errorDecoder() {
        return new CustomErrorDecoder();
    }
    @Bean
    public RequestInterceptor jwtRequestInterceptor() {
        return new FeignJwtInterceptor();
    }
}