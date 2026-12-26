"""Loads the shared catalogue (foods, recipes, exercises). Safe to run on every start."""

import csv
import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import session_factory
from app.models import Exercise, Food, Recipe, RecipeIngredient

HERE = Path(__file__).parent


def _list(value: str, separator: str = ";") -> list[str]:
    return [part.strip() for part in value.split(separator) if part.strip()]


def _steps(value: str) -> list[str]:
    return [part.strip() for part in value.split(" / ") if part.strip()]


def parse_foods() -> list[dict]:
    usda = json.loads((HERE / "usda_values.json").read_text(encoding="utf-8"))
    foods = []
    with (HERE / "foods.csv").open(encoding="utf-8") as handle:
        for row in csv.DictReader(handle, delimiter="|"):
            unit_name, _, unit_grams = row["unit"].partition(":")
            foods.append(
                {
                    "key": row["key"],
                    "name": row["name"],
                    "name_it": row["name_it"],
                    "category": row["category"],
                    "allergens": _list(row["allergens"]),
                    "tags": _list(row["tags"]),
                    "contains": _list(row["contains"]),
                    "aliases": _list(row["aliases"]),
                    "sub_group": row["sub_group"],
                    "color": row["color"],
                    "unit_name": unit_name or None,
                    "unit_grams": float(unit_grams) if unit_grams else None,
                    "nutrients": usda[row["key"]]["per_100g"],
                    "source": "usda",
                    "source_ref": str(usda[row["key"]]["fdc_id"]),
                }
            )
    return foods


def _blocks(filename: str) -> list[tuple[list[str], dict[str, str]]]:
    """Reads `key | field | ...` headers followed by `x: text` lines."""
    blocks: list[tuple[list[str], dict[str, str]]] = []
    for line in (HERE / filename).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("# "):
            continue
        if line[1:3] == ": ":
            blocks[-1][1][line[0]] = line[3:]
        else:
            blocks.append(([p.strip() for p in line.removeprefix("## ").split("|")], {}))
    return blocks


def parse_recipes() -> list[dict]:
    recipes = []
    for head, body in _blocks("recipes.txt"):
        key, title, title_it, slots, prep, cook, cost, tags = head
        recipe = {
            "key": key,
            "title": title,
            "title_it": title_it,
            "slots": _list(slots, ","),
            "prep_minutes": int(prep),
            "cook_minutes": int(cook),
            "cost": int(cost),
            "tags": _list(tags, ","),
            "steps": _steps(body["s"]),
            "ingredients": [
                (part.split()[0], float(part.split()[1])) for part in _list(body["i"], ",")
            ],
            "make_ahead": None,
            "make_ahead_minutes": None,
            "fridge_days": None,
            "freezable": False,
            "fresh_note": None,
        }
        if "p" in body:
            task, minutes, days, freezable, fresh = [p.strip() for p in body["p"].split("|")]
            recipe |= {
                "make_ahead": task,
                "make_ahead_minutes": int(minutes),
                "fridge_days": int(days),
                "freezable": freezable == "y",
                "fresh_note": fresh or None,
            }
        recipes.append(recipe)
    return recipes


def parse_exercises() -> list[dict]:
    exercises = []
    for head, body in _blocks("exercises.txt"):
        key, name, pattern, muscles, equipment, level, load_kind, unit, rest = head
        exercises.append(
            {
                "key": key,
                "name": name,
                "pattern": pattern,
                "muscles": _list(muscles, ","),
                "equipment": [] if equipment == "none" else _list(equipment, "+"),
                "level": int(level),
                "load_kind": load_kind,
                "unit": unit,
                "rest_seconds": int(rest),
                "description": body["d"],
                "technique": _steps(body["t"]),
                "caution": body["c"],
            }
        )
    return exercises


def _upsert(db: Session, model: type, rows: list[dict]) -> dict[str, object]:
    keys = [row["key"] for row in rows]
    existing = {item.key: item for item in db.scalars(select(model).where(model.key.in_(keys)))}
    for row in rows:
        item = existing.get(row["key"])
        if item is None:
            item = existing[row["key"]] = model(**row)
            db.add(item)
        else:
            for name, value in row.items():
                setattr(item, name, value)
    db.flush()
    return existing


def seed_catalogue(db: Session) -> None:
    foods = _upsert(db, Food, parse_foods())
    _upsert(db, Exercise, parse_exercises())
    rows = parse_recipes()
    ingredients = {row["key"]: row.pop("ingredients") for row in rows}
    for key, recipe in _upsert(db, Recipe, rows).items():
        wanted = [(foods[food].id, grams) for food, grams in ingredients[key]]
        if [(i.food_id, i.grams) for i in recipe.ingredients] != wanted:
            recipe.ingredients = [
                RecipeIngredient(position=n, food_id=food_id, grams=grams)
                for n, (food_id, grams) in enumerate(wanted)
            ]
    db.commit()


if __name__ == "__main__":
    with session_factory()() as session:
        seed_catalogue(session)
    print("Catalogue ready")
