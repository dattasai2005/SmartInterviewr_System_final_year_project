# Use an official OpenJDK runtime as a parent image
FROM openjdk:17-jdk-slim

# Set the working directory in the container
WORKDIR /app

# Copy the pom.xml and source code
COPY pom.xml .
COPY src ./src
COPY .mvn ./.mvn
COPY mvnw .
COPY mvnw.cmd .

# Build the application
# Note: In a real production environment, you might want to use a multi-stage build or cache dependencies.
# For simplicity, we are building it here.
RUN ./mvnw clean package -DskipTests

# Run the jar file
# The jar file name depends on the artifactId and version in pom.xml
CMD ["java", "-jar", "target/backend-0.0.1-SNAPSHOT.jar"]
