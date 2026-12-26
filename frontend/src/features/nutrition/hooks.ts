import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { Dashboard, Meal, MealDetail, MealPlan } from "@/types/api";

import * as foodApi from "./api";
import { errorText } from "./error-text";

/** Everything derived from what is on the weekly plan. */
function invalidatePlan(client: QueryClient) {
  return Promise.all(
    ["meal-plan", "meal", "shopping", "prep", "dashboard"].map((key) => client.invalidateQueries({ queryKey: [key] })),
  );
}

function replaceMeal(plan: MealPlan | null | undefined, meal: Pick<Meal, "id"> & Partial<Meal>) {
  if (!plan) return plan;
  return {
    ...plan,
    days: plan.days.map((day) => ({
      ...day,
      meals: day.meals.map((current) => (current.id === meal.id ? { ...current, ...meal } : current)),
    })),
  };
}

export const useMealPlan = (week: string, enabled = true) =>
  useQuery({ queryKey: ["meal-plan", week], queryFn: () => foodApi.getMealPlan(week), enabled });

export function useCreateMealPlan(week: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (regenerate: boolean) => foodApi.createMealPlan(week, regenerate),
    onSuccess: async (plan, regenerate) => {
      client.setQueryData(["meal-plan", week], plan);
      toast.success(regenerate ? "New meals are on your plan" : "Your week is planned");
      await invalidatePlan(client);
    },
    onError: (error) => toast.error(errorText(error, "The plan could not be made. Try again.")),
  });
}

export const useMeal = (id: string) => useQuery({ queryKey: ["meal", id], queryFn: () => foodApi.getMeal(id) });

/** Shows the tick at once and takes it back if the server refuses. */
export function useCompleteMeal() {
  const client = useQueryClient();
  const show = (id: string, completed: boolean) => {
    client.setQueriesData<MealPlan | null>({ queryKey: ["meal-plan"] }, (plan) => replaceMeal(plan, { id, completed }));
    client.setQueryData<MealDetail>(["meal", id], (meal) => (meal ? { ...meal, completed } : meal));
    client.setQueryData<Dashboard>(
      ["dashboard"],
      (today) =>
        today && { ...today, meals: today.meals.map((meal) => (meal.id === id ? { ...meal, completed } : meal)) },
    );
  };
  return useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) => foodApi.setMealCompleted(id, completed),
    onMutate: async ({ id, completed }) => {
      await Promise.all([
        client.cancelQueries({ queryKey: ["meal-plan"] }),
        client.cancelQueries({ queryKey: ["meal", id] }),
        client.cancelQueries({ queryKey: ["dashboard"] }),
      ]);
      show(id, completed);
    },
    onError: (error, { id, completed }) => {
      show(id, !completed);
      toast.error(errorText(error, "That was not saved. Try again."));
    },
    onSettled: (_data, _error, { id }) =>
      Promise.all(
        [["meal-plan"], ["meal", id], ["dashboard"], ["progress"]].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      ),
  });
}

/** Pending until the meal has been read again, so old steps never sit under a new title. */
export function useChangeRecipe() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ mealId, recipeId }: { mealId: string; recipeId: string | null }) =>
      foodApi.setMealRecipe(mealId, recipeId),
    onSuccess: async (meal) => {
      await invalidatePlan(client);
      if (meal.recipe) toast.success(`${meal.recipe.title} is on your plan`);
      else toast("No other suitable recipe was found for this meal");
    },
    onError: (error) => toast.error(errorText(error, "The recipe could not be changed. Try again.")),
  });
}

export function useChangeIngredient(mealId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ ingredientId, change }: { ingredientId: string; change: foodApi.IngredientChange }) =>
      foodApi.changeMealIngredient(mealId, ingredientId, change),
    onSuccess: async (meal) => {
      client.setQueryData<MealDetail>(["meal", mealId], (current) => (current ? { ...current, ...meal } : current));
      toast.success("Meal updated");
      await invalidatePlan(client);
    },
    onError: (error) => toast.error(errorText(error, "The ingredient could not be changed. Try again.")),
  });
}

export const useExclusions = () => useQuery({ queryKey: ["exclusions"], queryFn: foodApi.getExclusions });

export function useSaveExclusions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: foodApi.saveExclusions,
    onSuccess: async (saved) => {
      client.setQueryData(["exclusions"], saved);
      toast.success("Saved. Upcoming meals that broke these rules have been replaced.");
      await Promise.all([
        invalidatePlan(client),
        ...["profile", "recipes", "recipe", "foods"].map((key) => client.invalidateQueries({ queryKey: [key] })),
      ]);
    },
    onError: (error) => toast.error(errorText(error, "Your rules were not saved. Try again.")),
  });
}

export const useFoods = (q: string) =>
  useQuery({
    queryKey: ["foods", "catalogue", q],
    queryFn: () => foodApi.searchFoods(q),
    placeholderData: (previous) => previous,
  });

const external = { staleTime: 5 * 60_000, retry: false } as const;

export const useUsda = (q: string) =>
  useQuery({ queryKey: ["foods", "usda", q], queryFn: () => foodApi.searchUsda(q), enabled: q !== "", ...external });

/** Digits only means a barcode; anything else is a name search. */
export const isBarcode = (value: string) => /^\d{8,14}$/.test(value);

export const useProducts = (q: string) =>
  useQuery({
    queryKey: ["foods", "products", q],
    queryFn: async () => (isBarcode(q) ? [await foodApi.getProduct(q)] : foodApi.searchProducts(q)),
    enabled: q !== "",
    ...external,
  });

export function useSaveFood(source: "usda" | "products") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: source === "usda" ? foodApi.saveUsdaFood : foodApi.saveProduct,
    onSuccess: async (food) => {
      toast.success(`${food.name} is in your foods`);
      await client.invalidateQueries({ queryKey: ["foods", "catalogue"] });
    },
    onError: (error) => toast.error(errorText(error, "The food could not be saved. Try again.")),
  });
}
