import { api } from "@/services/client";
import type { FoodCategory, ShoppingItem, ShoppingList } from "@/types/api";

export interface NewItem {
  name: string;
  category: FoodCategory;
  note: string;
}

const enc = encodeURIComponent;

export const getShoppingList = (week: string) => api.get<ShoppingList | null>("/shopping", { week });
export const addItem = (listId: string, item: NewItem) =>
  api.post<ShoppingItem>(`/shopping/${enc(listId)}/items`, item);
export const checkItem = (id: string, checked: boolean) =>
  api.patch<ShoppingItem>(`/shopping/items/${enc(id)}`, { checked });
export const removeItem = (id: string) => api.delete<void>(`/shopping/items/${enc(id)}`);
