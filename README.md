# SMART INTERVIEWER

## Phase 1: Core Interface

### Prerequisites
- Java 17+
- Node.js 18+
- MySQL

### Database Setup
1. Create a database named `smart_interviewer`.
   ```sql
   CREATE DATABASE smart_interviewer;
   ```
2. Update `backend/src/main/resources/application.properties` with your MySQL credentials.

### Running the Backend
```bash
cd backend
./mvnw spring-boot:run
```
(Or use your IDE)

### Running the Frontend
```bash
cd frontend
npm run dev
```

### Access
- Frontend: http://localhost:5173
- Backend: http://localhost:8080
