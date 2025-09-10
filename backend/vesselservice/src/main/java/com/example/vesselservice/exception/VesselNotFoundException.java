package com.example.vesselservice.exception;

public class VesselNotFoundException extends RuntimeException {

    public VesselNotFoundException(String message) {
        super(message);
    }

    public VesselNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}
