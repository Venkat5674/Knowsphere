# Multi-stage build for KnowSphere Spring Boot backend (Java 21)
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser:appgroup

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

# Render injects PORT dynamically; JAVA_TOOL_OPTIONS tunes heap for 512 MB free instances
ENV JAVA_TOOL_OPTIONS="-Xmx360m -XX:+UseSerialGC"
ENTRYPOINT ["sh", "-c", "exec java -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
