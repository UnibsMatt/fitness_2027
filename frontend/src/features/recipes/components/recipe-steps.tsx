import type { Recipe } from "@/types/api";

import { EnglishOnlyNote, recipeLang } from "../english-only";
import { recipesText } from "../messages";

const SOURCE = { themealdb: "TheMealDB", fiveplate: "Fiveplate" } as const;

const text = recipesText.steps;

/** Only http(s) addresses from outside sources become links. */
const isWebLink = (url: string | null): url is string => url !== null && /^https?:\/\//i.test(url);

function Storage({ recipe }: { recipe: Recipe }) {
  const tips = [
    recipe.make_ahead,
    recipe.fridge_days ? text.keeps(recipe.fridge_days) : null,
    recipe.freezable ? text.freezable : null,
    recipe.fresh_note,
  ].filter((tip) => tip !== null && tip !== "");
  if (tips.length === 0) return null;
  return (
    <section aria-labelledby="storage-title">
      <h2 id="storage-title" className="text-xl">
        {text.storage}
      </h2>
      <ul className="mt-2 grid max-w-[65ch] gap-1.5">
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </section>
  );
}

export function RecipeSteps({ recipe }: { recipe: Recipe }) {
  return (
    <>
      <section aria-labelledby="steps-title">
        <h2 id="steps-title" className="text-xl">
          {text.method}
        </h2>
        <EnglishOnlyNote source={recipe.source} />
        {recipe.steps.length > 0 ? (
          <ol lang={recipeLang(recipe.source)} className="mt-3 grid max-w-[65ch] list-decimal gap-4 pl-6 marker:font-semibold marker:text-muted-foreground">
            {recipe.steps.map((step, index) => (
              <li key={index} className="pl-2">
                {step}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-muted-foreground">{text.noMethod}</p>
        )}
      </section>
      <Storage recipe={recipe} />
      <p className="text-sm text-muted-foreground">
        {text.from(SOURCE[recipe.source])}
        {isWebLink(recipe.source_url) && (
          <>
            {". "}
            <a
              className="inline-flex min-h-11 items-center underline underline-offset-4"
              href={recipe.source_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {text.original}
              <span className="sr-only"> {text.newTab}</span>
            </a>
          </>
        )}
      </p>
    </>
  );
}
