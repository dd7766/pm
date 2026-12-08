import os
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app
from app.database import init_db


def _make_client(tmp_path: Path) -> TestClient:
    os.environ["PM_DB_PATH"] = str(tmp_path / "test.db")
    init_db()
    return TestClient(app)


def test_get_board_returns_seeded_data(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    response = client.get("/api/board")
    assert response.status_code == 200
    data = response.json()
    assert len(data["columns"]) == 5
    assert len(data["cards"]) >= 8


def test_create_and_rename_column(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    create = client.post("/api/columns", json={"title": "New Column"})
    assert create.status_code == 200
    column_id = create.json()["id"]

    rename = client.patch(f"/api/columns/{column_id}", json={"title": "Renamed"})
    assert rename.status_code == 200

    board = client.get("/api/board").json()
    titles = [column["title"] for column in board["columns"]]
    assert "Renamed" in titles


def test_create_update_move_and_delete_card(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    board = client.get("/api/board").json()
    first_column = board["columns"][0]
    second_column = board["columns"][1]

    create = client.post(
        "/api/cards",
        json={
            "column_id": int(first_column["id"]),
            "title": "New Card",
            "details": "Details",
        },
    )
    assert create.status_code == 200
    card_id = create.json()["id"]

    update = client.patch(
        f"/api/cards/{card_id}",
        json={"title": "Updated Card", "details": "Updated details"},
    )
    assert update.status_code == 200
    updated = client.get("/api/board").json()
    assert updated["cards"][card_id]["title"] == "Updated Card"
    assert updated["cards"][card_id]["details"] == "Updated details"

    move = client.patch(
        f"/api/cards/{card_id}",
        json={"column_id": int(second_column["id"]), "position": 0},
    )
    assert move.status_code == 200

    updated = client.get("/api/board").json()
    assert card_id in updated["columns"][1]["cardIds"]

    delete = client.delete(f"/api/cards/{card_id}")
    assert delete.status_code == 200

    final = client.get("/api/board").json()
    assert card_id not in final["cards"]


def test_delete_column_removes_cards(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    board = client.get("/api/board").json()
    target_column = board["columns"][0]
    column_id = target_column["id"]
    card_ids = list(target_column["cardIds"])

    delete = client.delete(f"/api/columns/{column_id}")
    assert delete.status_code == 200

    updated = client.get("/api/board").json()
    assert column_id not in {column["id"] for column in updated["columns"]}
    for card_id in card_ids:
        assert card_id not in updated["cards"]


def test_users_cannot_access_each_others_board_data(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    alice_headers = {"X-User": "alice"}
    bob_headers = {"X-User": "bob"}

    alice_board = client.get("/api/board", headers=alice_headers).json()
    bob_board = client.get("/api/board", headers=bob_headers).json()
    alice_column_id = alice_board["columns"][0]["id"]

    create = client.post(
        "/api/cards",
        headers=alice_headers,
        json={"column_id": int(alice_column_id), "title": "Alice card"},
    )
    assert create.status_code == 200
    card_id = create.json()["id"]

    bob_board = client.get("/api/board", headers=bob_headers).json()
    assert card_id not in bob_board["cards"]
    assert client.post(
        "/api/cards",
        headers=bob_headers,
        json={"column_id": int(alice_column_id), "title": "Cross-user card"},
    ).status_code == 404
    assert client.patch(
        f"/api/cards/{card_id}",
        headers=bob_headers,
        json={"title": "Changed by Bob"},
    ).status_code == 404
    assert client.delete(
        f"/api/cards/{card_id}",
        headers=bob_headers,
    ).status_code == 404


def test_create_card_rejects_empty_title(tmp_path: Path) -> None:
    client = _make_client(tmp_path)
    column_id = client.get("/api/board").json()["columns"][0]["id"]

    response = client.post(
        "/api/cards",
        json={"column_id": int(column_id), "title": ""},
    )
    assert response.status_code == 422


def test_startup_creates_database_when_missing(monkeypatch, tmp_path: Path) -> None:
    db_path = tmp_path / "startup.db"
    monkeypatch.setenv("PM_DB_PATH", str(db_path))
    assert not db_path.exists()

    with TestClient(app) as startup_client:
        response = startup_client.get("/api/board")

    assert response.status_code == 200
    assert db_path.exists()
