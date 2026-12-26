import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorText } from "@/features/nutrition/error-text";

import * as recipesApi from "./api";
import { recipesText } from "./messages";

export const useRecipes = (filters: recipesApi.RecipeFilters, enabled = true) =>
  useQuery({
    queryKey: ["recipes", filters],
    queryFn: () => recipesApi.getRecipes(filters),
    placeholderData: (previous) => previous,
    enabled,
  });

export const useRecipe = (id: string) =>
  useQuery({ queryKey: ["recipe", id], queryFn: () => recipesApi.getRecipe(id) });

export function useFavorite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) => recipesApi.setFavorite(id, favorite),
    onSuccess: () =>
      Promise.all(
        ["recipes", "recipe", "meal", "meal-plan"].map((key) => client.invalidateQueries({ queryKey: [key] })),
      ),
    onError: (error) => toast.error(errorText(error, recipesText.toasts.favoriteFailed)),
  });
}

export const useDiscover = (search: { q?: string; area?: string }) =>
  useQuery({
    queryKey: ["recipes", "discover", search],
    queryFn: () => recipesApi.discoverRecipes(search),
    staleTime: 5 * 60_000,
    retry: false,
  });

export function useSaveDiscovered() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: recipesApi.saveDiscovered,
    onSuccess: async (recipe) => {
      toast.success(recipesText.toasts.saved(recipe.title));
      await client.invalidateQueries({ queryKey: ["recipes"] });
    },
    onError: (error) => toast.error(errorText(error, recipesText.toasts.saveFailed)),
  });
}
