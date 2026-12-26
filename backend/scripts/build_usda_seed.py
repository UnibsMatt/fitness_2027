"""Rebuild app/seed/usda_values.json from the USDA SR Legacy CSV release.

Usage: python scripts/build_usda_seed.py <extracted-dataset-dir>
Every nutrient value in the seed catalogue comes from this script; none are typed by hand.
A missing nutrient stays null. `@words` in foods.csv resolves to the shortest description
containing every word, and the resolved id and description are written to the output.
"""

import csv
import json
import sys
from pathlib import Path

SEED = Path(__file__).resolve().parents[1] / "app" / "seed"
NUTRIENTS = {
    "1008": "energy_kcal", "1003": "protein_g", "1004": "fat_g", "1258": "saturated_fat_g",
    "1005": "carbs_g", "2000": "sugars_g", "1079": "fiber_g", "1093": "sodium_mg",
}  # fmt: skip


def main(dataset: Path) -> None:
    with next(dataset.rglob("food.csv")).open(encoding="utf-8") as handle:
        descriptions = {row["fdc_id"]: row["description"] for row in csv.DictReader(handle)}
    with (SEED / "foods.csv").open(encoding="utf-8") as handle:
        foods = list(csv.DictReader(handle, delimiter="|"))

    resolved: dict[str, str] = {}
    for food in foods:
        ref = food["fdc_id"]
        if ref.startswith("@"):
            words = ref[1:].lower().split()
            hits = [i for i, text in descriptions.items() if all(w in text.lower() for w in words)]
            if not hits:
                raise SystemExit(f"No USDA match for {food['key']}: {ref}")
            ref = min(hits, key=lambda i: len(descriptions[i]))
        if ref not in descriptions:
            raise SystemExit(f"Unknown FDC id for {food['key']}: {ref}")
        resolved[food["key"]] = ref

    wanted = set(resolved.values())
    values: dict[str, dict[str, float]] = {i: {} for i in wanted}
    with next(dataset.rglob("food_nutrient.csv")).open(encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            name = NUTRIENTS.get(row["nutrient_id"])
            if name and row["fdc_id"] in wanted:
                values[row["fdc_id"]][name] = float(row["amount"])

    output = {
        key: {
            "fdc_id": int(ref),
            "description": descriptions[ref],
            "per_100g": {name: values[ref].get(name) for name in NUTRIENTS.values()},
        }
        for key, ref in resolved.items()
    }
    text = json.dumps(output, indent=1, ensure_ascii=False)
    (SEED / "usda_values.json").write_text(text + "\n", encoding="utf-8")
    for key, item in output.items():
        print(
            f"{key:18}{item['per_100g']['energy_kcal'] or 0:>6.0f} kcal  {item['description'][:80]}"
        )


if __name__ == "__main__":
    main(Path(sys.argv[1]))
