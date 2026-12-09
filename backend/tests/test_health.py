"""Health check integration test — proves backend is reachable."""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_returns_ok():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "version" in data
    assert "app" in data


def test_health_app_name():
    response = client.get("/health")
    data = response.json()
    assert "IP-SAKTI" in data["app"]
