from fastapi.testclient import TestClient

from main import app
from models import CaseResult, Judge
from services.wikidata_service import WikidataService


def test_search_completeness_excludes_missing_judges(monkeypatch):
    def make_case(case_id, judges):
        return CaseResult(
            case_id=case_id,
            title="Example judgment",
            description="Example",
            date="2024-01-01",
            citation="SC-1",
            court="Supreme Court of Ghana",
            judges=judges,
            article_url=f"https://www.wikidata.org/wiki/{case_id}",
        )

    cases = [
        make_case("Q1", [Judge(name="Ama Mensah")]),
        make_case("Q2", [Judge(name="Judges unavailable")]),
        make_case("Q3", []),
    ]

    async def fetch_cases(self, country):
        return cases

    monkeypatch.setattr(WikidataService, "fetch_cases", fetch_cases)
    with TestClient(app) as client:
        complete = client.get("/api/search", params={"data_complete": "true"})
        incomplete = client.get("/api/search", params={"data_complete": "false"})

    assert complete.status_code == 200
    assert incomplete.status_code == 200
    assert [case["case_id"] for case in complete.json()["results"]] == ["Q1"]
    assert [case["case_id"] for case in incomplete.json()["results"]] == ["Q2", "Q3"]
