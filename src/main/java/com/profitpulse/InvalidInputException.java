package com.profitpulse;

// Our own exception. We throw it when the user enters wrong data.
public class InvalidInputException extends RuntimeException {
    public InvalidInputException(String message) {
        super(message);
    }
}