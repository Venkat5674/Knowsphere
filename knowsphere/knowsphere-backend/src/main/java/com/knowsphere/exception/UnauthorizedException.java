package com.knowsphere.exception;

import org.springframework.http.HttpStatus;

public class UnauthorizedException extends KnowSphereException {

    public UnauthorizedException(String message) {
        super(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", message);
    }
}
