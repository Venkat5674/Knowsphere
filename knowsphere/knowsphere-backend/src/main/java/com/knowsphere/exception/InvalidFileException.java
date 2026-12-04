package com.knowsphere.exception;

import org.springframework.http.HttpStatus;

public class InvalidFileException extends KnowSphereException {

    public InvalidFileException(String message) {
        super(HttpStatus.BAD_REQUEST, "INVALID_FILE", message);
    }
}
