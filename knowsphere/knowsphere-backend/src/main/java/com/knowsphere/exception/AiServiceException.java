package com.knowsphere.exception;

import org.springframework.http.HttpStatus;

public class AiServiceException extends KnowSphereException {

    public AiServiceException(String message) {
        super(HttpStatus.BAD_GATEWAY, "AI_SERVICE_ERROR", message);
    }

    public AiServiceException(String message, Throwable cause) {
        super(HttpStatus.BAD_GATEWAY, "AI_SERVICE_ERROR", message, cause);
    }
}
