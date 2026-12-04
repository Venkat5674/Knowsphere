package com.knowsphere.ai;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.exception.AiServiceException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.ChatOptions;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.stereotype.Service;

/**
 * Generates grounded RAG responses using Gemini 2.5 Flash (primary) with automatic
 * failover to Gemini 2.5 Flash-Lite (backup) via Spring AI.
 */
@Service
public class GeminiChatService {

    private static final Logger log = LoggerFactory.getLogger(GeminiChatService.class);

    private final ChatModel chatModel;
    private final KnowSphereProperties.AiProperties aiProperties;

    public GeminiChatService(ChatModel chatModel, KnowSphereProperties properties) {
        this.chatModel = chatModel;
        this.aiProperties = properties.ai();
    }

    public String generateGroundedAnswer(String systemPrompt, String userPrompt) {
        if (!aiProperties.isConfigured()) {
            throw new AiServiceException("GEMINI_API_KEY is not configured on the backend server.");
        }

        try {
            return invokeModel(aiProperties.primaryModel(), systemPrompt, userPrompt);
        } catch (Exception primaryEx) {
            log.warn(
                    "Primary Gemini model ({}) failed: {}. Falling back to backup model ({}).",
                    aiProperties.primaryModel(),
                    primaryEx.getMessage(),
                    aiProperties.backupModel()
            );
            try {
                return invokeModel(aiProperties.backupModel(), systemPrompt, userPrompt);
            } catch (Exception backupEx) {
                log.error("Backup Gemini model ({}) also failed.", aiProperties.backupModel(), backupEx);
                throw new AiServiceException(
                        "Unable to generate an AI response right now. Please try again shortly.",
                        backupEx
                );
            }
        }
    }

    private String invokeModel(String modelName, String systemPrompt, String userPrompt) {
        ChatOptions options = ChatOptions.builder()
                .model(modelName)
                .temperature(0.2)
                .build();

        Prompt prompt = new Prompt(
                List.of(new SystemMessage(systemPrompt), new UserMessage(userPrompt)),
                options
        );

        ChatResponse response = chatModel.call(prompt);
        if (response == null || response.getResult() == null || response.getResult().getOutput() == null) {
            throw new AiServiceException("Gemini model returned an empty response.");
        }

        String text = response.getResult().getOutput().getText();
        if (text == null || text.isBlank()) {
            throw new AiServiceException("Gemini model returned blank output.");
        }
        return text.trim();
    }
}
