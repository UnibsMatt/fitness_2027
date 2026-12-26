import { api } from "@/services/client";
import type { Allergen, Food, Meal, MealDetail, MealPlan, Nutrients, ProfileInput } from "@/types/api";

export type Exclusions = Pick<ProfileInput, "exclusions" | "allergies">;

export interface UsdaFood {
  external_id: string;
  name: string;
  per_100g: Nutrients;
}

export interface Product {
  barcode: string;
  name: string;
  brand: string | null;
  image_url: string | null;
  ingredients_text: string | null;
  allergens: Allergen[];
  allergens_verified: boolean;
  per_100g: Nutrients;
  blocked_by: string[];
}

export interface IngredientChange {
  food_id?: string;
  grams?: number;
}

const enc = encodeURIComponent;

export const getMealPlan = (week: string) => api.get<MealPlan | null>("/meal-plans", { week });
export const createMealPlan = (week: string, regenerate: boolean) =>
  api.post<MealPlan>("/meal-plans", { week, regenerate });

export const getMeal = (id: string) => api.get<MealDetail>(`/meal-plans/meals/${enc(id)}`);
export const setMealCompleted = (id: string, completed: boolean) =>
  api.patch<Meal>(`/meal-plans/meals/${enc(id)}`, { completed });
/** A null recipe id asks the planner to pick another suitable recipe. */
export const setMealRecipe = (id: string, recipeId: string | null) =>
  api.put<Meal>(`/meal-plans/meals/${enc(id)}/recipe`, { recipe_id: recipeId });
export const changeMealIngredient = (id: string, ingredientId: string, change: IngredientChange) =>
  api.put<Meal>(`/meal-plans/meals/${enc(id)}/ingredients/${enc(ingredientId)}`, change);

export const getExclusions = () => api.get<Exclusions>("/profile/exclusions");
export const saveExclusions = (body: Exclusions) => api.put<Exclusions>("/profile/exclusions", body);

export const searchFoods = (q: string) => api.get<Food[]>("/nutrition/foods", { q });
export const searchUsda = (q: string) => api.get<UsdaFood[]>("/nutrition/usda", { q });
export const saveUsdaFood = (id: string) => api.post<Food>(`/nutrition/usda/${enc(id)}`);
export const searchProducts = (q: string) => api.get<Product[]>("/nutrition/products", { q });
export const getProduct = (barcode: string) => api.get<Product>(`/nutrition/products/${enc(barcode)}`);
export const saveProduct = (barcode: string) => api.post<Food>(`/nutrition/products/${enc(barcode)}`);
