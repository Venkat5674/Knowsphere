package com.knowsphere.exception;

import org.springframework.http.HttpStatus;

public class KnowSphereException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    public KnowSphereException(HttpStatus status, String errorCode, String message) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
    }

    public KnowSphereException(HttpStatus status, String errorCode, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
        this.errorCode = errorCode;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
