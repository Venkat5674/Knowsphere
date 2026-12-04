package com.knowsphere.exception;

import org.springframework.http.HttpStatus;

public class ForbiddenAccessException extends KnowSphereException {

    public ForbiddenAccessException(String message) {
        super(HttpStatus.FORBIDDEN, "FORBIDDEN", message);
    }
}
