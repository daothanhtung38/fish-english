# syntax=docker/dockerfile:1
FROM eclipse-temurin:25-jdk-alpine AS build
WORKDIR /build
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
COPY src src
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -ntp -DskipTests package

FROM eclipse-temurin:25-jre-alpine
WORKDIR /app
RUN addgroup -S luma && adduser -S luma -G luma
COPY --from=build --chown=luma:luma /build/target/luma-api-*.jar /app/app.jar
USER luma
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
