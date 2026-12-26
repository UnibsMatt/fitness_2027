from dataclasses import replace

import pytest

from app.services.challenge.adaptation import WeekEvidence, decide

GOOD = WeekEvidence(
    planned=3, completed=3, set_completion=1.0, effort=3, energy=4, recovery=4,
    sleep_hours=7.5, difficulty=3, pain_reported=False,
)  # fmt: skip


def test_good_week_progresses():
    assert decide(GOOD).decision == "progress"


@pytest.mark.parametrize(
    "change",
    [
        {"pain_reported": True}, {"recovery": 2}, {"energy": 1.5}, {"sleep_hours": 5.5},
        {"effort": 4.6},
    ],
)  # fmt: skip
def test_any_sign_of_poor_recovery_wins_over_good_performance(change):
    outcome = decide(replace(GOOD, **change))
    assert outcome.decision == "recover"
    assert outcome.reasons


@pytest.mark.parametrize(
    "change",
    [{"completed": 2}, {"set_completion": 0.7}, {"difficulty": 4}, {"recovery": None},
     {"planned": 0, "completed": 0}],
)  # fmt: skip
def test_plan_stays_level_without_full_evidence(change):
    assert decide(replace(GOOD, **change)).decision == "hold"
