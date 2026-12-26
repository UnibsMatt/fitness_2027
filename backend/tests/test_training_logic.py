import itertools
from collections import Counter
from datetime import date
from types import SimpleNamespace

import pytest

from app.models import Exercise, UserProfile, WorkoutSet
from app.seed.loader import parse_exercises
from app.services.challenge.phases import is_deload, phase_of
from app.services.challenge.plans import _patterns_that_fit
from app.services.safety import policy_for
from app.services.training.prescription import (
    DEMAND,
    WARM_UP_MINUTES,
    SessionItem,
    balance,
    estimated_seconds,
    lighter_phase,
    prescribe,
)
from app.services.training.selection import ALL_EQUIPMENT, candidates, choose
from app.services.training.splits import SESSION_ORDER, SPLITS, prioritised_patterns
from app.services.training.suggestions import suggest

TODAY = date(2027, 1, 4)
LIBRARY = [Exercise(**row) for row in parse_exercises()]


def profile(age=30, experience="intermediate", review=False) -> UserProfile:
    return UserProfile(
        date_of_birth=date(TODAY.year - age, 1, 1),
        experience=experience,
        needs_professional_review=review,
    )


def test_twenty_weeks_make_five_phases_with_a_deload_each():
    assert [phase_of(n) for n in range(1, 21)] == [p for p in range(1, 6) for _ in range(4)]
    assert [n for n in range(1, 21) if is_deload(n)] == [4, 8, 12, 16, 20]


@pytest.mark.parametrize("days", [3, 4, 5])
def test_split_has_one_template_per_day(days):
    assert len(SPLITS[days][1]) == days


@pytest.mark.parametrize("experience", ["beginner", "intermediate", "advanced"])
def test_deload_and_recovery_reduce_sets(experience):
    policy = policy_for(profile(experience=experience), TODAY)
    for phase in range(1, 6):
        args = {"phase": phase, "experience": experience, "policy": policy}
        normal = prescribe("squat", "reps", 90, **args).sets
        assert prescribe("squat", "reps", 90, **args, deload=True).sets <= normal
        assert prescribe("squat", "reps", 90, **args, recover=True).sets == max(1, normal - 1)


def test_minors_get_moderate_reps_sets_and_beginner_exercises():
    policy = policy_for(profile(age=15, experience="advanced"), TODAY)
    assert policy.is_minor and not policy.show_energy and not policy.allow_body_metrics
    for phase in range(1, 6):
        target = prescribe("squat", "reps", 90, phase=phase, experience="advanced", policy=policy)
        assert target.sets <= 3 and target.minimum >= 8 and target.maximum > target.minimum
    everything = ALL_EQUIPMENT
    assert all(e.level == 1 for e in candidates(LIBRARY, "squat", everything, policy))


@pytest.mark.parametrize("age", [14, 30, 70])
@pytest.mark.parametrize("gear", [(), ("dumbbells",), ("bands",), ("machines", "cables")])
def test_main_patterns_always_have_an_exercise(age, gear):
    policy = policy_for(profile(age=age, experience="beginner"), TODAY)
    for pattern in (
        "squat",
        "hinge",
        "lunge",
        "push_h",
        "push_v",
        "pull_h",
        "pull_v",
        "core",
        "abs",
        "conditioning",
        "mobility",
    ):
        options = candidates(LIBRARY, pattern, frozenset(gear), policy)
        assert options, pattern
        for need in itertools.chain.from_iterable(e.equipment for e in options):
            assert set(need.split("/")) & set(gear)


def test_lighter_phase_never_picks_the_more_demanding_one():
    for a, b in itertools.product(range(1, 6), repeat=2):
        assert DEMAND[lighter_phase(a, b)] == min(DEMAND[a], DEMAND[b])


def advice(sets, **overrides):
    values = {
        "load_kind": "dumbbell", "unit": "reps", "target_min": 8, "target_max": 10,
        "previous": [WorkoutSet(amount=a, weight_kg=w) for a, w in sets],
        "previous_target_sets": 3, "decision": "progress", "is_deload": False,
        "is_minor": False, "had_pain": False,
    }  # fmt: skip
    return suggest(**values | overrides)


def test_no_number_is_invented_without_history():
    assert advice([]).weight_kg is None


def test_load_goes_up_only_when_earned_and_allowed():
    full = [(10, 12.0)] * 3
    assert advice(full).weight_kg == 13
    assert advice(full[:2]).weight_kg == 12
    assert advice([(10, 12.0), (10, 12.0), (9, 12.0)]).weight_kg == 12
    for decision in ("hold", None):
        assert advice(full, decision=decision).weight_kg == 12
    for change in ({"decision": "recover"}, {"is_deload": True}, {"had_pain": True}):
        assert advice(full, **change).weight_kg == 10.5
    assert advice(full, is_minor=True).weight_kg == 12


@pytest.mark.parametrize("experience", ["beginner", "intermediate", "advanced"])
@pytest.mark.parametrize("goals", [["build_strength"], ["endurance"], ["mobility", "build_muscle"]])
@pytest.mark.parametrize("days", [3, 4, 5])
def test_gym_sessions_last_ninety_minutes_in_every_week(experience, goals, days):
    person = profile(experience=experience)
    person.session_minutes, person.gym_access, person.equipment = 90, "full_gym", []
    ctx = SimpleNamespace(profile=person, policy=policy_for(person, TODAY))
    pools = {p: candidates(LIBRARY, p, ALL_EQUIPMENT, ctx.policy) for p in SESSION_ORDER}
    weeks = itertools.product(range(1, 6), (False, True), (False, True))
    for phase, deload, recover in weeks:
        seen = Counter()
        for template in SPLITS[days][1]:
            patterns = _patterns_that_fit(
                ctx, prioritised_patterns(template, goals), pools, endurance="endurance" in goals
            )
            items, used = [], set()
            for pattern in patterns:
                exercise = choose(pools[pattern], occurrence=seen[pattern], phase=phase, used=used)
                seen[pattern] += 1
                used.add(exercise.key)
                target = prescribe(
                    pattern, exercise.unit, exercise.rest_seconds, phase=phase,
                    experience=experience, policy=ctx.policy, deload=deload, recover=recover,
                )  # fmt: skip
                items.append(SessionItem(pattern, exercise.unit, target))
            balance(items, 90, ctx.policy.maximum_cardio_seconds)
            seconds = sum(estimated_seconds(i.target, i.unit) for i in items)
            assert 90 <= WARM_UP_MINUTES + seconds / 60 < 93, (phase, deload, recover, patterns)
            assert {"abs", "conditioning", "mobility"} <= set(patterns)
            cardio = next(i.target.maximum for i in items if i.pattern == "conditioning")
            assert 15 * 60 <= cardio <= 60 * 60
