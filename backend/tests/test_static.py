from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


def test_serves_built_frontend_and_keeps_api(tmp_path: Path) -> None:
    (tmp_path / "index.html").write_text("<html><body>DevPath SPA</body></html>", encoding="utf-8")
    client = TestClient(create_app(frontend_dist=tmp_path))

    root = client.get("/")
    assert root.status_code == 200
    assert "DevPath SPA" in root.text

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}


def test_spa_fallback_for_client_routes_and_static_files(tmp_path: Path) -> None:
    (tmp_path / "index.html").write_text("<html><body>DevPath SPA</body></html>", encoding="utf-8")
    assets = tmp_path / "assets"
    assets.mkdir()
    (assets / "app.js").write_text("console.log('devpath')", encoding="utf-8")
    (tmp_path / "favicon.svg").write_text("<svg></svg>", encoding="utf-8")
    client = TestClient(create_app(frontend_dist=tmp_path))

    for route in ("/roadmap", "/roadmap/units/py-functions", "/projects/abc", "/settings", "/khong-co"):
        response = client.get(route)
        assert response.status_code == 200
        assert "DevPath SPA" in response.text

    asset = client.get("/assets/app.js")
    assert asset.status_code == 200
    assert "devpath" in asset.text

    favicon = client.get("/favicon.svg")
    assert favicon.status_code == 200
    assert "<svg" in favicon.text

    unknown_api = client.get("/api/khong-co")
    assert unknown_api.status_code == 404
    assert "DevPath SPA" not in unknown_api.text


def test_works_without_built_frontend() -> None:
    client = TestClient(create_app(frontend_dist=None))

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json() == {"status": "ok"}
