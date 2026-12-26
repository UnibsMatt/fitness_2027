"""Translates English text on its way out. Code, the database and logs stay in English."""

import re
from collections.abc import Iterator, Mapping
from contextlib import contextmanager
from contextvars import ContextVar
from functools import lru_cache

from app.locales.it import MESSAGES, MONTHS, UNITS

_locale: ContextVar[str] = ContextVar("locale", default="en")

PLACEHOLDER = re.compile(r"\{(\w+)\}")
NUMBER = re.compile(r"-?\d+(?:,\d{3})*(?:\.\d+)?")
DATE = re.compile(rf"(\d{{1,2}}) ({'|'.join(MONTHS)})")
# Placeholders that only ever hold a number.
NUMERIC = {"count", "size", "done", "planned", "minutes", "weeks", "age", "reps", "kg", "hours"}
# Placeholders filled with the user's own words, other people's data, or text already translated.
RAW = {"term", "raw", "link", "reasons", "options", "source", "reason"}


def current_locale() -> str:
    return _locale.get()


@contextmanager
def use_locale(locale: str) -> Iterator[None]:
    token = _locale.set("it" if locale == "it" else "en")
    try:
        yield
    finally:
        _locale.reset(token)


class LocaleMiddleware:
    """Pure ASGI, so the context variable reaches endpoints and exception handlers."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        accept = dict(scope["headers"]).get(b"accept-language", b"").strip().lower()
        with use_locale("it" if accept.startswith(b"it") else "en"):
            await self.app(scope, receive, send)


def tr(text: str, *, names: Mapping[str, str] | None = None) -> str:
    """`text` in the current language. Unknown text comes back unchanged.

    `names` adds food and recipe names that may appear inside the text.
    """
    if current_locale() != "it" or not text:
        return text
    found = translation(text, names)
    return text if found is None else found


def tr_parts(text: str, separator: str, *, names: Mapping[str, str] | None = None) -> str:
    """For stored text made of several messages."""
    return separator.join(tr(part, names=names) for part in text.split(separator))


def tr_sentences(text: str, *, names: Mapping[str, str] | None = None) -> str:
    return " ".join(tr(part, names=names) for part in re.split(r"(?<=\.) (?=[A-Z])", text))


@lru_cache(maxsize=1)
def _patterns() -> tuple[tuple[re.Pattern[str], str], ...]:
    """Keys with placeholders as anchored expressions, the most specific first."""
    templates = [key for key in MESSAGES if PLACEHOLDER.search(key)]
    templates.sort(key=lambda key: (-len(PLACEHOLDER.sub("", key)), len(PLACEHOLDER.findall(key))))
    patterns = []
    for key in templates:
        pieces = PLACEHOLDER.split(key)
        expression = "".join(
            re.escape(piece)
            if n % 2 == 0
            else f"(?P<{piece}>{NUMBER.pattern if piece in NUMERIC else '.+?'})"
            for n, piece in enumerate(pieces)
        )
        patterns.append((re.compile(expression, re.DOTALL), MESSAGES[key]))
    return tuple(patterns)


@lru_cache(maxsize=1)
def _lowercased() -> dict[str, str]:
    return {key.lower(): value for key, value in MESSAGES.items() if "{" not in key}


def translation(text: str, names: Mapping[str, str] | None = None) -> str | None:
    """The Italian for `text`, or None when there is none. Ignores the current language."""
    if text in MESSAGES:
        return MESSAGES[text]
    for pattern, template in _patterns():
        if match := pattern.fullmatch(text):
            values = match.groupdict()
            count = values.get("count")
            return template.format(
                **{kind: _value(kind, v, count, names or {}) for kind, v in values.items()}
            )
    parts = text.split(", ")  # lists of weekdays, allergens and the like
    if len(parts) > 1 and all(part in MESSAGES for part in parts):
        return ", ".join(MESSAGES[part] for part in parts)
    return None


def _number(value: str) -> str:
    return value.translate(str.maketrans(",.", ".,"))


def _value(kind: str, value: str, count: str | None, names: Mapping[str, str]) -> str:
    """One captured value in Italian."""
    if kind in RAW:
        return value
    if kind == "unit" and value in UNITS:
        return UNITS[value][count != "1"]
    if NUMBER.fullmatch(value):
        return _number(value)
    if value in names:
        return names[value]
    if value in MESSAGES:
        return MESSAGES[value]
    if value == value.lower() and value in _lowercased():
        found = _lowercased()[value]
        return found[:1].lower() + found[1:]
    if date := DATE.fullmatch(value):
        return f"{int(date[1])} {MONTHS[date[2]]}"
    if kind in ("amounts", "titles"):
        # Names may contain commas themselves, so they are replaced where they stand.
        if names:
            longest = sorted(names, key=len, reverse=True)
            pattern = "|".join(re.escape(name) for name in longest)
            value = re.sub(rf"(?<!\w)(?:{pattern})(?!\w)", lambda m: names[m[0]], value)
        return re.sub(r"(\d)\.(\d)", r"\1,\2", value) if kind == "amounts" else value
    if ", " in value:
        return ", ".join(_value(kind, part, count, names) for part in value.split(", "))
    return value
