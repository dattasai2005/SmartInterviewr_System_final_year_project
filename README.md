<div align="center">

# 🤖 Smart Interviewer System

*An intelligent, AI-driven interviewing platform designed to simulate realistic coding and behavioral interviews.*

[![React](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-blue)](https://react.dev/)
[![Java](https://img.shields.io/badge/Backend-Spring%20Boot%20(Java%2017)-green)](https://spring.io/projects/spring-boot)
[![Python](https://img.shields.io/badge/AI%20Service-Python%203-yellow)](https://www.python.org/)
[![MySQL](https://img.shields.io/badge/Database-MySQL-blue)](https://www.mysql.com/)

</div>

---

## 📖 Overview

The **Smart Interviewer System** is an advanced application engineered to provide candidates with a comprehensive and lifelike interview experience. Leveraging the power of artificial intelligence, it dynamically generates interview questions, assesses candidate responses in real-time, and provides constructive feedback.

Whether practicing for behavioral rounds or technical assessments, the platform ensures fairness, reduces latency with pre-generated questioning, and establishes a secure environment via integrated webcam proctoring.

## ✨ Key Features

- **Dynamic Question Generation:** AI-tailored questions adapted to user-selected difficulty levels and roles.
- **Real-Time Proctoring:** Built-in webcam tracking to ensure academic integrity and realistic simulation.
- **Speech & Audio Integration:** Seamless Text-to-Speech (TTS) capabilities for an interactive, conversational AI flow.
- **Code Execution & Analysis:** In-browser IDE support to parse, run, and evaluate candidate code.
- **Comprehensive Analytics:** Detailed historical performance tracking and actionable post-interview insights.

## 🏗️ Technology Stack

| Component | Technology |
|---|---|
| **Frontend** | React, TypeScript, Vite, Tailwind CSS |
| **Backend API** | Java 17, Spring Boot, Spring Security |
| **AI Processing** | Python, FastAPI/Flask (ai-service) |
| **Database** | MySQL |
| **Deployment** | Docker & Docker Compose |

## 🚀 Getting Started

Follow the instructions below to configure the system locally for development and testing.

### Prerequisites

Ensure you have the following installed on your machine:
- **Java 17+**
- **Node.js 18+**
- **Python 3.9+**
- **MySQL Server**

### 1. Database Setup

Create the primary database for the application:
```sql
CREATE DATABASE smart_interviewer;
```
Ensure your database credentials are updated in the backend properties file:
`backend/src/main/resources/application.properties`

### 2. Launching the Backend

Navigate to the Spring Boot directory and start the application:
```bash
cd backend
./mvnw spring-boot:run
```
*(The API will be available on `http://localhost:8080`)*

### 3. Launching the Frontend

Navigate to the frontend directory, install dependencies, and run the development server:
```bash
cd frontend
npm install
npm run dev
```
*(The user interface will be available on `http://localhost:5173`)*

### 4. Running the Complete Stack (Optional)

You can also use the packaged batch scripts to boot up the entire system or rely on Docker Compose:
- **Windows Batch**: `./start_all.bat`
- **Docker**: `docker-compose up --build`

## 📂 Project Structure

```text
SMART INTERVIEWER/
├── ai-service/        # Python service for AI orchestration, TTS, and prompt handling
├── backend/           # Spring Boot REST API for business logic and data persistence
├── frontend/          # React SPA delivering the client dashboard and interview room
├── database/          # SQL scripts and data migration tools
├── tools/             # Bundled utilities (e.g., Maven local setup)
└── docker-compose.yml # Containerized orchestration configuration
```

## 🤝 Contributing

Contributions are always welcome. Please ensure your code adheres to standard linting rules and passes all existing test suites before raising a Pull Request.

---
*Developed as a Final Year Project to bridge the gap between human evaluation and automated intelligent assessment.*
