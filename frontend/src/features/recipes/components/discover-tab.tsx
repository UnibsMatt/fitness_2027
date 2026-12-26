import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { EmptyState, ErrorState } from "@/components/layout/page";
import { RecipeImage } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { LookupSearch } from "@/features/nutrition/components/lookup-search";

import type { DiscoveredRecipe } from "../api";
import { recipeLang } from "../english-only";
import { useDiscover, useSaveDiscovered } from "../hooks";
import { recipesText } from "../messages";
import { AREAS } from "../recipe-options";

const text = recipesText.discover;

function DiscoverTile({ recipe }: { recipe: DiscoveredRecipe }) {
  const save = useSaveDiscovered();
  const navigate = useNavigate();
  return (
    <li className="flex flex-col items-center gap-3 p-2 text-center">
      <RecipeImage recipe={{ ...recipe, colors: [] }} className="aspect-square w-full max-w-44 rounded-full" />
      <h3 lang={recipeLang("themealdb")} className="text-base">
        {recipe.title}
      </h3>
      {recipe.saved_recipe_id ? (
        <Button asChild variant="ghost" className="mt-auto">
          <Link to={`/recipes/${recipe.saved_recipe_id}`} aria-label={text.open(recipe.title)}>
            {text.savedOpen}
          </Link>
        </Button>
      ) : (
        <Button
          variant="outline"
          className="mt-auto"
          aria-label={text.saveTitle(recipe.title)}
          disabled={save.isPending}
          onClick={() =>
            save.mutate(recipe.external_id, { onSuccess: (saved) => void navigate(`/recipes/${saved.id}`) })
          }
        >
          {save.isPending ? text.saving : text.save}
        </Button>
      )}
    </li>
  );
}

function Results({ search }: { search: { q?: string; area?: string } }) {
  const found = useDiscover(search);
  if (found.isPending) {
    return (
      <div role="status" aria-label={text.loading} className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} className="aspect-square rounded-full" />
        ))}
      </div>
    );
  }
  if (found.isError) return <ErrorState error={found.error} onRetry={() => void found.refetch()} />;
  if (found.data.length === 0) {
    return <EmptyState title={text.noneTitle} body={text.noneBody} />;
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
        {text.intro}
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-[1_1_18rem]">
          <LookupSearch label={text.searchLabel} placeholder={text.searchPlaceholder} onSearch={(q) => setSearch({ q })} />
        </div>
        <Select value={search.area ?? ""} onValueChange={(area) => setSearch({ area })}>
          <SelectTrigger aria-label={text.cuisine} className="w-44">
            <SelectValue placeholder={text.cuisine} />
          </SelectTrigger>
          <SelectContent>
            {AREAS.map((area) => (
              <SelectItem key={area} value={area}>
                {recipesText.areas[area]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Results search={search} />
    </div>
  );
}
