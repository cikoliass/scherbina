import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.yandex import yandex_service

client = TestClient(app)


def test_health():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_status():
    resp = client.get("/api/status")
    assert resp.status_code == 200
    data = resp.json()
    assert "status" in data
    assert "has_cache" in data


def test_get_data_and_304():
    # 1. Fetch data
    resp1 = client.get("/api/data")
    assert resp1.status_code == 200
    assert "ETag" in resp1.headers
    etag = resp1.headers["ETag"]
    data = resp1.json()
    assert "sections" in data
    assert "students" in data
    assert len(data["students"]) == 28

    # 2. Test 304 with If-None-Match
    resp2 = client.get("/api/data", headers={"If-None-Match": etag})
    assert resp2.status_code == 304

    # 3. Test force refresh
    resp3 = client.get("/api/data?force=true")
    assert resp3.status_code == 200
