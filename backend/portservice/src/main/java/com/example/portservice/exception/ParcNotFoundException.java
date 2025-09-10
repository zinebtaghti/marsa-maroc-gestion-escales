package com.example.portservice.exception;

public class ParcNotFoundException extends RuntimeException {

    public ParcNotFoundException(String message) {
        super(message);
    }

    public ParcNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}