import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { EmptyState, ErrorState } from "@/components/layout/page";
import { RecipeImage } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { LookupSearch } from "@/features/nutrition/components/lookup-search";

import type { DiscoveredRecipe } from "../api";
import { useDiscover, useSaveDiscovered } from "../hooks";
import { AREAS } from "../recipe-options";

function DiscoverTile({ recipe }: { recipe: DiscoveredRecipe }) {
  const save = useSaveDiscovered();
  const navigate = useNavigate();
  return (
    <li className="flex flex-col items-center gap-3 p-2 text-center">
      <RecipeImage recipe={{ ...recipe, colors: [] }} className="aspect-square w-full max-w-44 rounded-full" />
      <h3 className="text-base">{recipe.title}</h3>
      {recipe.saved_recipe_id ? (
        <Button asChild variant="ghost" className="mt-auto">
          <Link to={`/recipes/${recipe.saved_recipe_id}`} aria-label={`Open ${recipe.title}`}>
            Saved. Open
          </Link>
        </Button>
      ) : (
        <Button
          variant="outline"
          className="mt-auto"
          aria-label={`Save ${recipe.title}`}
          disabled={save.isPending}
          onClick={() =>
            save.mutate(recipe.external_id, { onSuccess: (saved) => void navigate(`/recipes/${saved.id}`) })
          }
        >
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      )}
    </li>
  );
}

function Results({ search }: { search: { q?: string; area?: string } }) {
  const found = useDiscover(search);
  if (found.isPending) {
    return (
      <div role="status" aria-label="Loading recipes" className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} className="aspect-square rounded-full" />
        ))}
      </div>
    );
  }
  if (found.isError) return <ErrorState error={found.error} onRetry={() => void found.refetch()} />;
  if (found.data.length === 0) {
    return <EmptyState title="No dish by that name" body="Try one plain word, or pick a cuisine." />;
  }
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
      {found.data.map((recipe) => (
        <DiscoverTile key={recipe.external_id} recipe={recipe} />
      ))}
    </ul>
  );
}

export function DiscoverTab() {
  const [search, setSearch] = useState<{ q?: string; area?: string }>({ area: AREAS[0] });
  return (
    <div className="grid gap-6">
      <p className="max-w-[65ch] text-muted-foreground">
        New dishes from TheMealDB. Save one and we check its ingredients against your rules.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-[1_1_18rem]">
          <LookupSearch label="Dish name, in English" placeholder="Risotto" onSearch={(q) => setSearch({ q })} />
        </div>
        <Select value={search.area ?? ""} onValueChange={(area) => setSearch({ area })}>
          <SelectTrigger aria-label="Cuisine" className="w-44">
            <SelectValue placeholder="Cuisine" />
          </SelectTrigger>
          <SelectContent>
            {AREAS.map((area) => (
              <SelectItem key={area} value={area}>
                {area}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Results search={search} />
    </div>
  );
}
