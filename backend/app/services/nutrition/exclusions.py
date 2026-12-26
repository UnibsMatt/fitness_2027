"""Decides whether a user may be served a food. Pure functions: every entry point asks here.

Curated foods are judged by their allergens, tags, names and hidden components. Anything imported is
judged by its text as well, because its tags and allergens may be missing.
"""

import re
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from typing import Protocol

from app.services.nutrition.text import Words, positions, same, words
from app.services.nutrition.vocabulary import (
    ALLERGENS,
    DIETS,
    FILLERS,
    GROUPS,
    LABEL_WORDS,
    LOOKALIKES,
    SAME_FOOD,
    Group,
)

UNCONFIRMED = "Allergens not confirmed"
WATER = tuple(
    words(w) for w in ("water", "boiling water", "cold water", "hot water", "ice", "acqua")
)


class FoodLike(Protocol):
    key: str
    name: str
    name_it: str
    owner_id: object
    category: str
    allergens: list[str]
    allergens_verified: bool
    tags: list[str]
    contains: list[str]
    aliases: list[str]


@dataclass(frozen=True)
class Rules:
    diet: str = "omnivore"
    allergies: Mapping[str, str] = field(default_factory=dict)  # allergen -> allergy | intolerance
    terms: tuple[str, ...] = ()


@dataclass(frozen=True)
class Term:
    label: str
    phrase: Words
    groups: tuple[Group, ...]
    also: tuple[Words, ...]  # other names of the same food


@dataclass(frozen=True)
class Facts:
    """A food together with everything hidden inside it."""

    curated: bool
    verified: bool
    allergens: frozenset[str]
    tags: frozenset[str]
    categories: frozenset[str]
    texts: tuple[tuple[Words, str], ...]


TRANSLATED = tuple(tuple(words(name) for name in names) for names in SAME_FOOD)
LOOKALIKE_WORDS = {
    words(word): tuple(words(phrase) for phrase in phrases) for word, phrases in LOOKALIKES.items()
}


def _is_lookalike(text: Words, at: int, phrase: Words, language: str) -> bool:
    """True for the "milk" in "coconut milk" and the "gluten" in "gluten-free"."""
    after = text[at + len(phrase) : at + len(phrase) + 2]
    if after[:1] == ("free",) and after[1:] not in {("range",), ("run",)}:
        return True
    if at and text[at - 1] in {"senza", "without"}:
        return True
    for word, lookalikes in LOOKALIKE_WORDS.items():
        if same(word, phrase, language):
            for other in lookalikes:
                if any(s <= at < s + len(other) for s in positions(text, other, language)):
                    return True
    return False


def mentions(text: Words, phrase: Words, language: str = "en it", literal: bool = False) -> bool:
    return any(
        literal or not _is_lookalike(text, at, phrase, language)
        for at in positions(text, phrase, language)
    )


def is_water(label: str) -> bool:
    return words(label) in WATER


def _strip_fillers(phrase: Words) -> Words:
    start, end = 0, len(phrase)
    while start < end and phrase[start] in FILLERS:
        start += 1
    while end > start and phrase[end - 1] in FILLERS:
        end -= 1
    return phrase[start:end] or phrase


def split_term(term: str) -> list[Words]:
    """ "No fish, and raw eggs" -> fish / eggs."""
    parts = re.split(r"[,;/&+]|\b(?:and|or|e|ed|o)\b", term.casefold())
    return [phrase for part in parts if (phrase := _strip_fillers(words(part)))]


def _names(food: FoodLike) -> tuple[Words, ...]:
    return tuple(words(n) for n in (food.key, food.name, food.name_it, *food.aliases) if n)


def infer_allergens(text: str, declared_only: bool = False) -> set[str]:
    """Allergens a text gives away. Finding none proves nothing.

    `declared_only` keeps to the plain words for each allergen, which is precise enough to show.
    """
    tokens = words(text)
    return {
        allergen
        for allergen, group in ALLERGENS.items()
        if any(
            mentions(tokens, words(word))
            for word in (LABEL_WORDS.get(allergen, group.names) if declared_only else group.words)
        )
    }


class Exclusions:
    """`catalogue` maps food keys to foods; it resolves hidden components."""

    def __init__(self, rules: Rules, catalogue: Mapping[str, FoodLike]):
        self.rules = rules
        self.catalogue = catalogue
        self.terms = [
            self._term(term.strip(), phrase) for term in rules.terms for phrase in split_term(term)
        ]
        # Holds each food as well, so an id is never reused by another object.
        self._seen: dict[int, tuple[FoodLike, tuple[str, ...]]] = {}

    def _term(self, label: str, phrase: Words) -> Term:
        groups = tuple(g for g in GROUPS if any(same(phrase, words(name)) for name in g.names))
        also: tuple[Words, ...] = ()
        if not groups:
            for food in self.catalogue.values():
                names = _names(food)
                if any(same(phrase, name) for name in names):
                    also += names
        for names in TRANSLATED:
            if any(same(phrase, name) for name in names):
                also += names
        return Term(label, phrase, groups, also)

    def _facts(self, food: FoodLike) -> Facts:
        allergens, tags, categories = set(food.allergens), set(food.tags), {food.category}
        texts: list[tuple[Words, str]] = []
        seen: set[str] = set()
        queue = [food]
        while queue:
            item = queue.pop()
            if item.key in seen:
                continue
            seen.add(item.key)
            allergens |= set(item.allergens)
            tags |= set(item.tags)
            language = "en" if item.owner_id is None else "en it"
            texts += [(words(t), language) for t in (item.name, *item.tags)]
            texts += [(words(alias), "en it") for alias in item.aliases]
            texts.append((words(item.name_it), "it"))
            if item.owner_id is None:
                texts.append((words(item.key), "en"))
            for part in item.contains:
                hidden = self.catalogue.get(part.strip().casefold())
                if hidden is not None:
                    queue.append(hidden)
                else:
                    texts.append((words(part), "en it"))
        return Facts(
            curated=food.owner_id is None and food.allergens_verified,
            verified=food.allergens_verified,
            allergens=frozenset(allergens),
            tags=frozenset(tags),
            categories=frozenset(categories),
            texts=tuple((text, language) for text, language in texts if text),
        )

    @staticmethod
    def _in_group(facts: Facts, group: Group) -> bool:
        if facts.allergens & group.allergens or facts.tags & group.tags:
            return True
        if group.category and group.category in facts.categories:
            return True
        if facts.curated and (group.allergens or group.tags or group.category):
            return False
        return any(
            mentions(text, words(word), language, group.literal)
            for word in group.words
            for text, language in facts.texts
        )

    def _term_hits(self, facts: Facts, term: Term) -> bool:
        if any(self._in_group(facts, group) for group in term.groups):
            return True
        literal = any(group.literal for group in term.groups)
        phrases = (term.phrase,) if facts.curated else (term.phrase, *term.also)
        return any(
            mentions(text, phrase, language, literal)
            for phrase in phrases
            for text, language in facts.texts
        )

    def _judge(self, facts: Facts) -> list[str]:
        reasons = []
        for allergen, kind in self.rules.allergies.items():
            if self._in_group(facts, ALLERGENS[allergen]) or allergen in facts.allergens:
                reasons.append(f"Contains {allergen} ({kind})")
        if self.rules.allergies and not facts.verified:
            reasons.append(UNCONFIRMED)
        confirmed = {f"diet_{self.rules.diet}", "diet_vegan"} & facts.tags
        denied = f"diet_not_{self.rules.diet}" in facts.tags or (
            self.rules.diet == "vegan" and "diet_not_vegetarian" in facts.tags
        )
        if denied or (
            not (confirmed and self.rules.diet in ("vegetarian", "vegan"))
            and any(self._in_group(facts, group) for group in DIETS[self.rules.diet])
        ):
            reasons.append(f"Not {self.rules.diet}")
        reasons += [f"You exclude {t.label}" for t in self.terms if self._term_hits(facts, t)]
        return list(dict.fromkeys(reasons))

    def food(self, food: FoodLike) -> list[str]:
        """Why this user cannot have the food; empty means it is allowed."""
        if id(food) not in self._seen:
            self._seen[id(food)] = (food, tuple(self._judge(self._facts(food))))
        return list(self._seen[id(food)][1])

    def text(self, label: str) -> list[str]:
        """The same question for an ingredient that matched no known food."""
        if is_water(label):
            return []
        empty = frozenset()
        return self._judge(Facts(False, False, empty, empty, empty, ((words(label), "en it"),)))

    def ingredients(self, items: Iterable, fully_mapped: bool = True) -> list[str]:
        """`items` have `food` (or None) and `label`."""
        reasons = []
        for item in items:
            name = item.food.name if item.food else item.label
            found = self.food(item.food) if item.food else self.text(item.label)
            reasons += [f"{reason}: {name}" for reason in found]
        if self.rules.allergies and not fully_mapped and not reasons:
            reasons.append(UNCONFIRMED)
        return list(dict.fromkeys(reasons))

    def recipe(self, recipe) -> list[str]:
        reasons = self.ingredients(recipe.ingredients, recipe.fully_mapped)
        if not recipe.fully_mapped:
            reasons += [r for r in self.text(recipe.title) if r != UNCONFIRMED]
        return list(dict.fromkeys(reasons))

    def unknown_terms(self) -> list[str]:
        """Terms that match nothing we know, so the user can be told."""
        facts = [self._facts(food) for food in self.catalogue.values()]
        return [
            term.label
            for term in self.terms
            if not term.groups and not any(self._term_hits(fact, term) for fact in facts)
        ]
