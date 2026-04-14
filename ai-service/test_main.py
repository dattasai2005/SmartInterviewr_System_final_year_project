from fastapi.testclient import TestClient
import pytest
from unittest.mock import patch
from main import app, QuestionsRequest

client = TestClient(app)

def test_read_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"status": "AI Brain Online", "model": "llama3"}

@patch('main.ollama.chat')
def test_generate_multiple_questions(mock_chat):
    # Mock Ollama success response
    mock_chat.return_value = {
        'message': {
            'content': '{"questions": ["What is Virtual DOM?", "Explain hooks."]}'
        }
    }
    
    response = client.post(
        "/generate-questions",
        json={
            "role": "Software Developer",
            "difficulty": "Medium",
            "topic": "React",
            "count": 2
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "questions" in data
    assert isinstance(data["questions"], list)
    assert len(data["questions"]) == 2
    assert data["questions"][0] == "What is Virtual DOM?"

@patch('main.whisper.load_model')
def test_parse_empty_resume(mock_whisper):
    files = {'file': ('dummy.pdf', b'Not a real pdf content', 'application/pdf')}
    response = client.post("/parse-resume", files=files)
    assert response.status_code == 200
    data = response.json()
    assert "error" in data or "text" in data

@patch('main.ollama.chat')
def test_evaluate_answer(mock_chat):
    mock_chat.return_value = {
        'message': {
            'content': 'Score: 9/10\nFeedback: Great answer!\nImprovement: None.'
        }
    }
    response = client.post(
        "/evaluate-answer",
        json={
            "question": "What is React?",
            "answer": "A JavaScript library for building user interfaces.",
            "role": "Frontend Developer"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "evaluation" in data
    assert "Score: 9/10" in data["evaluation"]

