package com.knowsphere;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@ConfigurationPropertiesScan("com.knowsphere.config")
@EnableAsync
public class KnowSphereApplication {

    public static void main(String[] args) {
        loadDotEnvIfPresent();
        SpringApplication.run(KnowSphereApplication.class, args);
    }

    /**
     * Loads local .env entries into system properties only when not already supplied
     * by the host environment, allowing seamless local development and production deployment.
     */
    private static void loadDotEnvIfPresent() {
        Dotenv dotenv = Dotenv.configure()
                .ignoreIfMalformed()
                .ignoreIfMissing()
                .load();

        dotenv.entries().forEach(entry -> {
            String key = entry.getKey();
            if (System.getenv(key) == null && System.getProperty(key) == null) {
                System.setProperty(key, entry.getValue());
            }
        });
    }
}
