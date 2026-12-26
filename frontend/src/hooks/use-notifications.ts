import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/client";
import type { AppNotification } from "@/types/api";

interface Inbox {
  unread: number;
  items: AppNotification[];
}

const KEY = ["notifications"];

export function useNotifications() {
  return useQuery({ queryKey: KEY, queryFn: () => api.get<Inbox>("/notifications"), refetchInterval: 5 * 60_000 });
}

/** Marks one notification as read, or all of them when no id is given. */
export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id?: string) => api.post(id ? `/notifications/${id}/read` : "/notifications/read-all"),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: KEY });
      client.setQueryData<Inbox>(KEY, (inbox) => {
        if (!inbox) return inbox;
        const items = inbox.items.map((item) => (!id || item.id === id ? { ...item, read: true } : item));
        const wasUnread = inbox.items.some((item) => item.id === id && !item.read);
        return { items, unread: id ? inbox.unread - Number(wasUnread) : 0 };
      });
    },
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}
