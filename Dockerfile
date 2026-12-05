# Multi-stage build for KnowSphere Spring Boot backend (repo-root context for default Render Web Services)
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY knowsphere/knowsphere-backend/pom.xml .
RUN mvn -B -q dependency:go-offline

COPY knowsphere/knowsphere-backend/src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser:appgroup

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENV JAVA_TOOL_OPTIONS="-Xmx360m -XX:+UseSerialGC"
ENTRYPOINT ["sh", "-c", "exec java -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
