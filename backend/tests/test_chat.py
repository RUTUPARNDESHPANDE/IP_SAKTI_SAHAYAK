"""Chat endpoint tests."""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_chat_english():
    response = client.post("/chat", json={
        "question": "Can an Ayurvedic formulation be patented in India?",
        "language": "en",
        "jurisdiction": "india",
    })
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert data["language"] == "en"
    assert data["jurisdiction"] == "india"
    assert "disclaimer" in data


def test_chat_invalid_language():
    response = client.post("/chat", json={
        "question": "Test question",
        "language": "fr",  # unsupported
        "jurisdiction": "india",
    })
    assert response.status_code == 422  # Pydantic validation error


def test_chat_empty_question():
    response = client.post("/chat", json={
        "question": "",
        "language": "en",
        "jurisdiction": "india",
    })
    assert response.status_code == 422


def test_chat_kannada():
    response = client.post("/chat", json={
        "question": "ಆಯುರ್ವೇದ ಔಷಧಕ್ಕೆ ಪೇಟೆಂಟ್ ಸಿಗುತ್ತದೆಯೇ?",
        "language": "kn",
        "jurisdiction": "india",
    })
    assert response.status_code == 200
    assert response.json()["language"] == "kn"


def test_chat_hindi():
    response = client.post("/chat", json={
        "question": "क्या आयुर्वेदिक फॉर्मूलेशन को भारत में पेटेंट किया जा सकता है?",
        "language": "hi",
        "jurisdiction": "india",
    })
    assert response.status_code == 200
    assert response.json()["language"] == "hi"
