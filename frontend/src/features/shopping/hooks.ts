import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorText } from "@/features/nutrition/error-text";
import type { ShoppingItem, ShoppingList } from "@/types/api";

import * as shoppingApi from "./api";
import { shoppingText } from "./messages";

export const useShoppingList = (week: string) =>
  useQuery({ queryKey: ["shopping", week], queryFn: () => shoppingApi.getShoppingList(week) });

function useListCache(week: string) {
  const client = useQueryClient();
  const queryKey = ["shopping", week];
  return {
    client,
    queryKey,
    update: (change: (items: ShoppingItem[]) => ShoppingItem[]) =>
      client.setQueryData<ShoppingList | null>(queryKey, (list) =>
        list ? { ...list, items: change(list.items) } : list,
      ),
    refresh: () =>
      Promise.all([client.invalidateQueries({ queryKey }), client.invalidateQueries({ queryKey: ["dashboard"] })]),
  };
}

/**
 * Ticks at once. A failure puts back that one item only, so other ticks made in the meantime survive, and the
 * list is read again only after the last tick has landed.
 */
export function useCheckItem(week: string) {
  const { client, queryKey, update, refresh } = useListCache(week);
  const mutationKey = ["shopping-check", week];
  const show = (id: string, checked: boolean) =>
    update((items) => items.map((item) => (item.id === id ? { ...item, checked } : item)));
  return useMutation({
    mutationKey,
    mutationFn: ({ id, checked }: { id: string; checked: boolean }) => shoppingApi.checkItem(id, checked),
    onMutate: async ({ id, checked }) => {
      await client.cancelQueries({ queryKey });
      show(id, checked);
    },
    onError: (error, { id, checked }) => {
      show(id, !checked);
      toast.error(errorText(error, shoppingText.toasts.tickFailed));
    },
    onSettled: () => (client.isMutating({ mutationKey }) === 1 ? refresh() : undefined),
  });
}

export function useAddItem(week: string, listId: string) {
  const { update, refresh } = useListCache(week);
  return useMutation({
    mutationFn: (item: shoppingApi.NewItem) => shoppingApi.addItem(listId, item),
    onSuccess: async (item) => {
      update((items) => [...items, item]);
      await refresh();
    },
    onError: (error) => toast.error(errorText(error, shoppingText.toasts.addFailed)),
  });
}

export function useRemoveItem(week: string) {
  const { update, refresh } = useListCache(week);
  return useMutation({
    mutationFn: shoppingApi.removeItem,
    onSuccess: async (_data, id) => {
      update((items) => items.filter((item) => item.id !== id));
      await refresh();
    },
    onError: (error) => toast.error(errorText(error, shoppingText.toasts.removeFailed)),
  });
}
