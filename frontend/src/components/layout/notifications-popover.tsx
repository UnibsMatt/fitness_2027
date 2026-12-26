import { Bell } from "lucide-react";
import { Popover } from "radix-ui";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useMarkRead, useNotifications } from "@/hooks/use-notifications";
import type { AppNotification } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";

export function NotificationsPopover() {
  const { data } = useNotifications();
  const unread = data?.unread ?? 0;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
          <Bell aria-hidden />
          {unread > 0 && (
            <span className="absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs text-primary-foreground tabular-nums">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          aria-label="Notifications"
          className="z-50 max-h-[min(32rem,var(--radix-popover-content-available-height))] w-[min(24rem,calc(100vw-1.5rem))] animate-pop-in overflow-y-auto rounded-card border bg-popover p-2"
        >
          <Inbox />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Inbox() {
  const { data, isError, refetch } = useNotifications();
  const markRead = useMarkRead();
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-2 pl-3">
        <h2 className="text-lg">Notifications</h2>
        {!!data?.unread && <Button variant="ghost" size="sm" onClick={() => markRead.mutate(undefined)}>Mark all read</Button>}
      </div>
      {isError && !data ? (
        <div className="p-3">
          <p className="mb-3 text-muted-foreground">Your notifications didn't load.</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : !data ? (
        <Skeleton className="m-3 h-16" />
      ) : data.items.length === 0 ? (
        <p className="p-3 text-muted-foreground">Nothing yet. Reminders for training, meals and reviews show up here.</p>
      ) : (
        <ul>{data.items.map((item) => <InboxItem key={item.id} item={item} onOpen={() => !item.read && markRead.mutate(item.id)} />)}</ul>
      )}
    </>
  );
}

function InboxItem({ item, onOpen }: { item: AppNotification; onOpen: () => void }) {
  return (
    <li>
      <Popover.Close asChild>
        <Link to={item.link || "/"} onClick={onOpen} className="flex gap-3 rounded-control p-3 -outline-offset-2 hover:bg-border">
          <span className={cn("mt-1.5 size-3 shrink-0 rounded-full border-[3.5px]", item.read ? "border-transparent" : "border-foreground")} />
          <span className="min-w-0">
            <span className={cn("block", !item.read && "font-semibold")}>
              {item.title}
              {!item.read && <span className="sr-only"> (unread)</span>}
            </span>
            <span className="block text-sm text-muted-foreground">{item.body}</span>
            <span className="block text-xs text-muted-foreground">{formatDate(item.created_at)}</span>
          </span>
        </Link>
      </Popover.Close>
    </li>
  );
}
