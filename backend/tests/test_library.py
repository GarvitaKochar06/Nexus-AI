from fastapi.testclient import TestClient
from app.main import app

ROOT = "/api/v1/library"


def register(client, name):
    response = client.post("/api/v1/auth/register", json={
        "email": name + "@example.org", "password": "Example12345!", "full_name": name})
    return {"Authorization": "Bearer " + response.json()["access_token"]}


def test_library():
    with TestClient(app) as client:
        a, b = register(client, "Ada"), register(client, "Grace")
        docs = ROOT + "/documents"
        assert client.get(docs).status_code == 401
        assert client.post(docs, headers=a, files={"file": ("scan.pdf", b"bad")}).status_code == 422
        doc = client.post(docs, headers=a, files={"file": ("notes.txt", b"Orchid ships on Friday.")})
        assert doc.status_code == 201
        path = docs + "/" + doc.json()["id"]
        assert client.get(docs, headers=b).json()["files"] == []
        assert client.delete(path, headers=b).status_code == 404
        question = {"question": "When does Orchid ship?"}
        def sources(headers):
            return client.post(ROOT + "/ask", headers=headers, json=question).json()["sources"]
        assert not sources(b)
        assert sources(a) == [{"name": "notes.txt", "page": 1, "text": "Orchid ships on Friday."}]
        assert client.delete(path, headers=a).is_success
        assert not sources(a)
