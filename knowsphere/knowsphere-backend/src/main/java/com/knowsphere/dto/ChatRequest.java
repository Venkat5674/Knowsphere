package com.knowsphere.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record ChatRequest(
        @NotBlank(message = "Please enter a question.")
        @Size(max = 4000, message = "Question must not exceed 4,000 characters.")
        String question,

        List<UUID> documentIds
) {
}
