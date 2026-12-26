import { useState } from "react";
import type { RecipeSummary } from "@/types/api";
import { cn } from "@/utils/cn";
import { DishPlate } from "./dish-plate";

interface RecipeImageProps {
  recipe: Pick<RecipeSummary, "title" | "image_url" | "colors">;
  className?: string;
}

/** The recipe's photo, or its drawn plate when there is no photo or it fails to load. Size it with className. */
export function RecipeImage({ recipe, className }: RecipeImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = recipe.image_url;
  return (
    <div className={cn("flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-control bg-raised", className)}>
      {url && url !== failedUrl ? (
        <img src={url} alt="" loading="lazy" className="size-full object-cover" onError={() => setFailedUrl(url)} />
      ) : (
        <div className="flex aspect-square h-[86%] max-w-[86%] items-center justify-center">
          <DishPlate colors={recipe.colors} size="100%" />
        </div>
      )}
    </div>
  );
}
