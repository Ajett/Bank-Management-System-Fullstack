package com.ajeetbank.backend.exception;

public class InvalidPinException extends RuntimeException {
    public InvalidPinException(String message) { super(message); }
}
