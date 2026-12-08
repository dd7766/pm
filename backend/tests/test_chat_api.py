import os

from fastapi.testclient import TestClient

from app.main import app
from app.database import init_db

client = TestClient(app)


def test_chat_missing_api_key(monkeypatch, tmp_path) -> None:
    os.environ["PM_DB_PATH"] = str(tmp_path / "test.db")
    init_db()
    monkeypatch.setenv("OPENAI_API_KEY", "")
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    response = client.post("/api/chat", json={"message": "2+2"})
    assert response.status_code == 500
    assert response.json() == {"detail": "OPENAI_API_KEY not configured"}
