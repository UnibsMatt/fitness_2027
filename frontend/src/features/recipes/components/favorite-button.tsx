import { Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { RecipeSummary } from "@/types/api";
import { cn } from "@/utils/cn";

import { useFavorite } from "../hooks";
import { recipesText } from "../messages";

export function FavoriteButton({ recipe }: { recipe: Pick<RecipeSummary, "id" | "title" | "favorite"> }) {
  const favorite = useFavorite();
  const on = favorite.isPending ? favorite.variables.favorite : recipe.favorite;
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-11"
      aria-pressed={on}
      aria-label={recipesText.favorite.label(recipe.title)}
      disabled={favorite.isPending}
      onClick={() => favorite.mutate({ id: recipe.id, favorite: !recipe.favorite })}
    >
      <Heart aria-hidden className={cn("size-5", on && "fill-current")} />
    </Button>
  );
}
