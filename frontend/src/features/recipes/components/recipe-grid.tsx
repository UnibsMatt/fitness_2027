import { Ban, Heart } from "lucide-react";
import { Link } from "react-router";

import { RecipeImage } from "@/components/plates";
import type { RecipeSummary } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatMinutes } from "@/utils/format";

import { recipeLang } from "../english-only";
import { recipesText } from "../messages";

function RecipeTile({ recipe }: { recipe: RecipeSummary }) {
  const blocked = recipe.blocked_by.length > 0;
  return (
    <Link to={`/recipes/${recipe.id}`} className="group flex h-full flex-col items-center gap-3 rounded-card p-2 text-center">
      <RecipeImage
        recipe={recipe}
        className={cn(
          "aspect-square w-full max-w-44 rounded-full object-cover transition-transform duration-200 group-hover:scale-[1.03]",
          blocked && "opacity-40 grayscale",
        )}
      />
      <span>
        <span lang={recipeLang(recipe.source)} className="block leading-snug font-semibold group-hover:underline">
          {recipe.title}
        </span>
        <span className="mt-1 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          {recipe.total_minutes !== null && formatMinutes(recipe.total_minutes)}
          {recipe.favorite && (
            <>
              <Heart aria-hidden className="size-4 fill-current" />
              <span className="sr-only">{recipesText.favorite.badge}</span>
            </>
          )}
        </span>
        {blocked && (
          <span className="mt-1 flex items-start justify-center gap-1.5 text-sm font-semibold">
            <Ban aria-hidden className="mt-0.5 size-4 shrink-0" />
            {recipesText.blocked.notForYou(recipe.blocked_by.join(", "))}
          </span>
        )}
      </span>
    </Link>
  );
}

export function RecipeGrid({ recipes }: { recipes: RecipeSummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <RecipeTile recipe={recipe} />
        </li>
      ))}
    </ul>
  );
}
