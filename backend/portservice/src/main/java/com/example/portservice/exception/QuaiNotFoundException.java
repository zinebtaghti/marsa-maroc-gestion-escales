package com.example.portservice.exception;
public class QuaiNotFoundException extends RuntimeException {

    public QuaiNotFoundException(String message) {
        super(message);
    }

    public QuaiNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}
