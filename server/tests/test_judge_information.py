import pytest

from fastapi.testclient import TestClient

from main import app
from models import CaseResult, Judge
from services.judge_information import has_judge_information
from services.wikidata_service import WikidataService


@pytest.mark.parametrize(
    ("names", "expected"),
    [
        ([], False),
        (["Judges unavailable"], False),
        (["  JUDGES UNAVAILABLE  ", "  "], False),
        (["Ama Mensah"], True),
        (["Judges unavailable", "Ama Mensah"], True),
    ],
)
def test_has_judge_information(names, expected):
    assert has_judge_information([Judge(name=name) for name in names]) is expected


def test_wikidata_case_without_judges_uses_empty_list():
    binding = {
        "item": {"value": "http://www.wikidata.org/entity/Q136433921"},
        "itemLabel": {"value": "Odehe Vrs Mensah & 2 Ors"},
    }
    case = WikidataService().parse_wikidata_binding(binding, "ghana")
    assert case is not None
    assert case.judges == []


def test_quality_counts_judgments_without_named_judges(monkeypatch):
    judge_lists = [
        [],
        [Judge(name="Judges unavailable")],
        [Judge(name="  ")],
        [Judge(name="Judges unavailable"), Judge(name="Ama Mensah")],
    ]
    cases = [
        CaseResult(
            case_id=f"Q{index}",
            title="Example judgment",
            description="Example",
            date="2024-01-01",
            citation="SC-1",
            court="Supreme Court of Ghana",
            judges=judges,
            article_url=f"https://www.wikidata.org/wiki/Q{index}",
        )
        for index, judges in enumerate(judge_lists, 1)
    ]

    async def fetch_cases(self, country):
        return cases

    monkeypatch.setattr(WikidataService, "fetch_cases", fetch_cases)
    with TestClient(app) as client:
        response = client.get("/api/quality")

    assert response.status_code == 200
    assert response.json()["missing_judges"] == 3
