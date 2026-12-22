# Stage 1: Build de produção do frontend Angular
FROM node:22-alpine AS frontend-build
WORKDIR /frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN CI=true NG_CLI_ANALYTICS=false npx ng build --configuration production

# Stage 2: Build do backend Spring Boot com o frontend embutido em static/
FROM maven:3.9-eclipse-temurin-21-alpine AS backend-build
WORKDIR /app
COPY pom.xml ./
RUN mvn -B dependency:go-offline
COPY src ./src
COPY --from=frontend-build /frontend/dist/frontend/browser ./src/main/resources/static
RUN mvn -B -DskipTests package

# Stage 3: Runtime enxuto (otimizado para o limite de 512 MB RAM do Render free)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=backend-build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-XX:+UseSerialGC", "-jar", "app.jar"]
