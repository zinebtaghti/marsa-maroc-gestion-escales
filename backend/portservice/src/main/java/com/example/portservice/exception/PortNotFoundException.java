package com.example.portservice.exception;

public class PortNotFoundException extends RuntimeException {

    public PortNotFoundException(String message) {
        super(message);
    }

    public PortNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}