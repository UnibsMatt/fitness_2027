"""Word matching that survives case, accents and plurals in English and Italian."""

import re
import unicodedata
from functools import lru_cache

SPELLINGS = {
    "yoghurt": "yogurt", "yoghourt": "yogurt", "soya": "soy", "chile": "chilli", "chili": "chilli",
    "mollusk": "mollusc", "houmous": "hummus", "humus": "hummus", "hommus": "hummus",
    "shrimps": "shrimp", "uovo": "uova", "pilchards": "sardine", "pilchard": "sardine",
}  # fmt: skip

Words = tuple[str, ...]


@lru_cache(maxsize=20_000)
def words(text: str) -> Words:
    text = text.casefold().replace("œ", "oe").replace("æ", "ae")
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    return tuple(w for w in re.findall(r"[^\W_]+", text) if w != "s")


def _english(word: str) -> set[str]:
    forms = {word}
    if len(word) > 3 and word.endswith("s") and not word.endswith(("ss", "us", "is")):
        forms.add(word[:-1])
        if word.endswith("es"):
            forms.add(word[:-2])
        if word.endswith("ies"):
            forms.add(word[:-3] + "y")
        if word.endswith("ves"):
            forms |= {word[:-3] + "f", word[:-3] + "fe"}
    return forms


# Longest endings first. "c" and "g" keep their sound, so pesce (fish) never meets pesca (peach).
ITALIAN_ENDINGS = (
    ("che", ("ca",)), ("ghe", ("ga",)), ("chi", ("co",)), ("ghi", ("go",)),
    ("cia", ("ce",)), ("gia", ("ge",)), ("ca", ("che",)), ("ga", ("ghe",)),
    ("co", ("chi", "ci")), ("go", ("ghi", "gi")), ("ce", ("cia", "ci")), ("ge", ("gia", "gi")),
    ("io", ("i",)), ("a", ("e",)), ("o", ("i",)), ("e", ("a", "i")), ("i", ("o", "e", "io")),
)  # fmt: skip


def _italian(word: str) -> set[str]:
    if len(word) > 3:
        for ending, others in ITALIAN_ENDINGS:
            if word.endswith(ending):
                return {word, *(word.removesuffix(ending) + other for other in others)}
    return {word}


@lru_cache(maxsize=50_000)
def forms(word: str, language: str) -> frozenset[str]:
    found = {word}
    if "en" in language:
        found |= _english(word)
    if "it" in language:
        found |= _italian(word)
    return frozenset(found | {SPELLINGS[w] for w in found if w in SPELLINGS})


def positions(text: Words, phrase: Words, language: str) -> list[int]:
    """Where `phrase` starts inside `text`. `language` is "en", "it" or "en it"."""
    size = len(phrase)
    if not size or size > len(text):
        return []
    wanted = [forms(w, language) for w in phrase]
    return [
        start
        for start in range(len(text) - size + 1)
        if all(
            not wanted[n].isdisjoint(forms(text[start + n], language)) for n in range(size)
        )
    ]


def same(a: Words, b: Words, language: str = "en it") -> bool:
    return len(a) == len(b) and bool(positions(a, b, language))
