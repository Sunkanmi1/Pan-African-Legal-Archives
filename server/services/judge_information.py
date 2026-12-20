from collections.abc import Iterable

from models import Judge


def has_judge_information(judges: Iterable[Judge]) -> bool:
    """Return whether at least one judge has a recorded name."""
    return any(
        judge.name.strip().casefold() not in {"", "judges unavailable"}
        for judge in judges
    )
