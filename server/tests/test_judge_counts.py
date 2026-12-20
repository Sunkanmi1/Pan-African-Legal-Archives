from fastapi.testclient import TestClient

from main import app
from models import CaseResult, Judge
from services.wikidata_service import WikidataService
from services.wikipedia_service import WikipediaService


def test_judge_counts_distinct_judgments(monkeypatch):
    judge = Judge(name="Ama Mensah", wikidata_id="Q100")
    judge_lists = [
        [judge, judge, Judge(name="Judges unavailable")],
        [judge],
        [],
    ]
    cases = [
        CaseResult(
            case_id=f"Q{index}", title="Example", description="Example",
            date="2024-01-01", citation="SC-1", court="Supreme Court of Ghana",
            judges=judges, article_url=f"https://www.wikidata.org/wiki/Q{index}",
        )
        for index, judges in enumerate(judge_lists, 1)
    ]

    async def fetch_cases(self, country):
        return cases

    async def enrich_judges(self, judges):
        return [dict(judge, wikipedia_title=None, wikipedia_url=None) for judge in judges]

    monkeypatch.setattr(WikidataService, "fetch_cases", fetch_cases)
    monkeypatch.setattr(WikipediaService, "enrich_judges", enrich_judges)
    with TestClient(app) as client:
        response = client.get("/api/judges")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["case_count"] == 2
