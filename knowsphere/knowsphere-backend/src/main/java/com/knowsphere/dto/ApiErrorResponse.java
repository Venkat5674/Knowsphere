package com.knowsphere.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Instant;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiErrorResponse(
        boolean success,
        int status,
        String code,
        String message,
        String path,
        Map<String, String> fieldErrors,
        Instant timestamp
) {
}
