import type { FoodCategory, ShoppingItem } from "@/types/api";

/** The order most shops are walked in. */
export const CATEGORIES: FoodCategory[] = ["vegetables", "fruit", "protein", "dairy", "grains", "other"];

export const groupItems = (items: ShoppingItem[]) =>
  CATEGORIES.map((category) => ({ category, items: items.filter((item) => item.category === category) })).filter(
    (group) => group.items.length > 0,
  );
