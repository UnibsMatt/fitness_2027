import { api } from "@/services/client";
import type { Recipe, RecipeSummary } from "@/types/api";

export type RecipeSlot = RecipeSummary["slots"][number];

export interface RecipeFilters {
  q?: string;
  slot?: RecipeSlot;
  favorites?: boolean;
  max_minutes?: number;
  include_blocked?: boolean;
}

export interface DiscoveredRecipe {
  external_id: string;
  title: string;
  image_url: string | null;
  saved_recipe_id: string | null;
}

const enc = encodeURIComponent;

export function getRecipes(filters: RecipeFilters) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== "" && value !== false),
  );
  return api.get<RecipeSummary[]>("/recipes", params);
}
export const getRecipe = (id: string) => api.get<Recipe>(`/recipes/${enc(id)}`);
export const setFavorite = (id: string, favorite: boolean) =>
  favorite ? api.put<void>(`/recipes/${enc(id)}/favorite`) : api.delete<void>(`/recipes/${enc(id)}/favorite`);
export const discoverRecipes = (search: { q?: string; area?: string }) =>
  api.get<DiscoveredRecipe[]>("/recipes/discover", { ...search });
export const saveDiscovered = (externalId: string) => api.post<Recipe>(`/recipes/discover/${enc(externalId)}`);
