import { NutritionLine } from "@/components/nutrition-line";
import { EnglishOnlyNote, recipeLang } from "@/features/recipes/english-only";
import type { Ingredient, Recipe } from "@/types/api";
import { ALLERGEN_LABELS, formatMinutes, ingredientAmount, SLOT_LABELS } from "@/utils/format";

import { weekdayName } from "../dates";
import { bookText } from "../messages";
import type { Entry } from "../week-entries";

const text = bookText.meal;

function Ingredients({ items }: { items: Ingredient[] }) {
  return (
    <div className="mt-2">
      <h5 className="font-semibold">{text.ingredients}</h5>
      <ul className="gap-x-8 sm:columns-2 print:columns-2">
        {items.map((item) => (
          <li key={item.id} className="break-inside-avoid">
            {item.name}: <span className="tabular-nums">{ingredientAmount(item)}</span>
            {item.allergens.length > 0 && (
              <span className="text-muted-foreground">
                {" "}
                ({text.contains(item.allergens.map((allergen) => ALLERGEN_LABELS[allergen]).join(", "))})
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Method({ recipe }: { recipe: Recipe }) {
  const lang = recipeLang(recipe.source);
  const storage = [recipe.fridge_days ? text.keeps(recipe.fridge_days) : null, recipe.freezable ? text.freezable : null]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="mt-2">
      <h5 className="font-semibold">{text.method}</h5>
      <EnglishOnlyNote source={recipe.source} />
      {recipe.steps.length > 0 ? (
        <ol lang={lang} className="list-decimal pl-6">
          {recipe.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      ) : (
        <p>{text.noMethod}</p>
      )}
      {(recipe.make_ahead || storage) && (
        <p className="mt-2">
          <strong className="font-semibold">{text.makeAhead}: </strong>
          {recipe.make_ahead && <span lang={lang}>{recipe.make_ahead} </span>}
          {storage}
        </p>
      )}
      {recipe.fresh_note && (
        <p className="mt-1">
          <strong className="font-semibold">{text.fresh}: </strong>
          <span lang={lang}>{recipe.fresh_note}</span>
        </p>
      )}
    </div>
  );
}

const Warning = ({ children }: { children: string }) => (
  <p className="mt-2 border-l-4 border-foreground pl-3 font-semibold">{children}</p>
);

/** One meal: in full the first time its recipe appears in the week, afterwards with a pointer to it. */
export function MealBlock({ entry: { meal, recipe, seenAt, showIngredients } }: { entry: Entry }) {
  const summary = meal.recipe;
  return (
    <article className="mb-4 break-inside-avoid border-t pt-3 wrap-break-word">
      <h4 className="text-lg">
        <span className="font-normal">{SLOT_LABELS[meal.slot]}</span>
        {summary && (
          <>
            {": "}
            <span lang={recipeLang(summary.source)}>{summary.title}</span>
          </>
        )}
      </h4>
      {!summary && <Warning>{text.nothing}</Warning>}
      {summary && !recipe && <Warning>{text.missing}</Warning>}
      {summary && recipe && (
        <>
          {summary.total_minutes !== null && (
            <p className="text-muted-foreground">{formatMinutes(summary.total_minutes)}</p>
          )}
          <NutritionLine nutrition={meal.nutrition} />
          {summary.blocked_by.length > 0 && <Warning>{text.blocked(summary.blocked_by.join(", "))}</Warning>}
          {meal.customized && <Warning>{text.customized}</Warning>}
          {seenAt && <p className="mt-1">{text.reference(weekdayName(seenAt.date), SLOT_LABELS[seenAt.slot].toLowerCase())}</p>}
          {showIngredients && <Ingredients items={meal.ingredients} />}
          {!seenAt && <Method recipe={recipe} />}
        </>
      )}
    </article>
  );
}
