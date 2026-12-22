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

def test_workspace():
    with TestClient(app) as client:
        a, b = register(client, "Jess"), register(client, "Cleo")
        for route, data in [
            ("memory/", {"category":"goal","content":"Study"}),
            ("lifeos/tasks", {"title":"Review"}),
            ("career/applications", {"company_name":"Example","job_title":"Analyst"}),
        ]:
            url = "/api/v1/" + route
            assert client.post(url, headers=a, json=data).is_success
            assert len(client.get(url, headers=a).json()) == 1
            assert not client.get(url, headers=b).json()
        assert client.get("/api/v1/career/applications/analytics", headers=a).json()["total"] == 1
        for account, count in [(a, 1), (b, 0)]:
            stats = client.get("/api/v1/dashboard/overview", headers=account).json()
            assert stats["metrics"]["active_tasks_count"] == count
            assert stats["quick_stats"]["memory_count"] == count

def test_ranked_evidence():
    import json
    from app.api.v1.endpoints.documents import rank
    rows = [("plan.pdf", json.dumps(["Orchid project budget is $500.", "Orchid trials start Friday."])),
            ("guide.md", json.dumps(["Maple project trials end Monday."]))]
    for question, expected in [
        ("Orchid trials", ("plan.pdf", 2)),
        ("What is the project budget?", ("plan.pdf", 1)),
        ("When do Maple trials end?", ("guide.md", 1)),
        ("Friday", ("plan.pdf", 2)),
        ("Which project is Maple?", ("guide.md", 1)),
    ]:
        best = rank(question, rows)[0]
        assert (best["name"], best["page"]) == expected
    assert rank("Where is Saturn?", rows) == []


def test_generation_opt_in(monkeypatch):
    import httpx
    from app.api.v1.endpoints import documents
    calls = []
    def generate(url, **kwargs):
        calls.append(kwargs["json"])
        return httpx.Response(200, request=httpx.Request("POST", url), json={
            "candidates":[{"content":{"parts":[{"text":"Friday [1]"}]}}]})
    monkeypatch.setattr(documents.settings, "GEMINI_API_KEY", "test-only")
    monkeypatch.setattr(documents.httpx, "post", generate)
    with TestClient(app) as client:
        headers = register(client, "Ravi")
        client.post(ROOT + "/documents", headers=headers, files={"file":("a.txt", b"Orchid ships Friday")})
        def ask(generate):
            return client.post(ROOT + "/ask", headers=headers, json={
                "question":"When does Orchid ship?", "generate":generate}).json()
        assert ask(False)["sources"] and not calls
        assert ask(True)["answer"] == "Friday [1]"
        assert len(calls) == 1

def test_semantic_resume():
    from app.core import semantic
    import pytest
    if not semantic.available():
        pytest.skip("Run python fetch_model.py to exercise MiniLM")
    with TestClient(app) as client:
        a, b = register(client, "Kim"), register(client, "Bo")
        upload = client.post(ROOT + "/documents", headers=a, files={"file": ("notes.txt", b"The car costs 500 dollars.")})
        assert client.post(ROOT + "/ask", headers=a, json={"question":"How much is the automobile?"}).json()["sources"][0]["name"] == "notes.txt"
        doc = client.post(ROOT + "/documents", headers=a, files={"file": ("resume.md", b"Projects\nBuilt a Python API.")})
        body = {"document_id":doc.json()["id"], "description":"Python, SQL and C++ experience"}
        assert client.post(ROOT + "/resume", headers=b, json=body).status_code == 404
        result = client.post(ROOT + "/resume", headers=a, json=body).json()
        assert result["evidence"][0]["skill"] == "Python"
        assert result["missing"] == ["SQL", "C++"]
        assert client.delete(ROOT + "/documents/" + upload.json()["id"], headers=a).is_success

def test_social_exchange(monkeypatch):
    from app.api.v1.endpoints import social
    from starlette.responses import RedirectResponse

    class Provider:
        async def authorize_redirect(self, request, callback):
            return RedirectResponse(callback)

        async def authorize_access_token(self, request):
            return {"userinfo":{"email_verified":True, "sub":"123", "email":"mock@example.org"}}

    monkeypatch.setattr(social, "enabled", ["google"])
    monkeypatch.setattr(social.oauth, "create_client", lambda _: Provider())
    with TestClient(app) as client:
        verifier = "a" * 50
        root = "/api/v1/oauth"
        r = client.get(root + "/google/start?challenge=" + social.digest(verifier), follow_redirects=False)
        r = client.get(root + "/google/callback", follow_redirects=False)
        code = r.headers["location"].split("#ticket=")[1]
        def exchange(value):
            return client.post(root + "/exchange", json={"ticket":code, "verifier":value})
        assert exchange("b" * 50).status_code == 401
        assert exchange(verifier).json()["email"] == "mock@example.org"
        assert exchange(verifier).status_code == 401

def test_reject_expired_and_invalid_tokens():
    from datetime import timedelta
    from app.core.security import create_access_token
    with TestClient(app) as client:
        for token in ["invalid", create_access_token("example", timedelta(seconds=-30))]:
            result = client.get(ROOT + "/documents", headers={"Authorization": "Bearer " + token})
            assert result.status_code == 401

def test_login_and_required_claims():
    import jwt
    from app.core.config import settings
    with TestClient(app) as client:
        register(client, "SessionTest")
        session = client.post("/api/v1/auth/login", json={
            "email": "SessionTest@example.org", "password": "Example12345!"}).json()
        def get_docs(token):
            return client.get(ROOT + "/documents", headers={"Authorization": "Bearer "+token})
        assert get_docs(session["access_token"]).status_code == 200
        no_exp = jwt.encode({"sub":session["user_id"]},settings.SECRET_KEY,algorithm=settings.ALGORITHM)
        assert get_docs(no_exp).status_code == 401
