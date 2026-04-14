# Smart Interviewer - Startup Guide

## Quick Start (Recommended)

### Option 1: Complete Automatic Startup ⭐
```bash
start_all.bat
```
This will automatically:
- ✅ Check and start Ollama
- ✅ Start AI Service (Python)
- ✅ Start Backend (Spring Boot)
- ✅ Start Frontend (React)

**Three windows will open** - keep them all running!

---

## Option 2: Manual Startup

If you prefer to start services individually:

### Step 1: Start Ollama
```bash
ollama serve
```
Keep this terminal open.

### Step 2: Start AI Service
```bash
cd ai-service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python main.py
```
Keep this terminal open.

### Step 3: Start Backend & Frontend
```bash
run_with_auto_maven.bat
```

---

## First-Time Setup

### Prerequisites
1. **Node.js** - [Download](https://nodejs.org)
2. **Python 3.8+** - [Download](https://python.org)
3. **Ollama** - [Download](https://ollama.ai)

### Install Ollama Model
After installing Ollama:
```bash
ollama pull llama3
```

---

## Service URLs

Once everything is running:
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:8080
- **AI Service**: http://localhost:5000
- **Ollama**: http://localhost:11434

---

## Troubleshooting

### "Ollama not found"
- Install Ollama from https://ollama.ai
- Make sure it's in your system PATH
- Run `ollama pull llama3` after installation

### "AI Service connection failed"
- Make sure Ollama is running first
- Check that port 5000 is not in use
- Verify Python dependencies are installed

### "Backend won't start"
- Make sure Java 17+ is installed
- Check that port 8080 is available
- Maven will auto-download on first run

---

## Stopping Services

To stop all services:
1. Close all three terminal windows
2. If Ollama is still running: `taskkill /F /IM ollama.exe`
