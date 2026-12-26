import { Link, NavLink } from "react-router";
import { cn } from "@/utils/cn";
import { Brand } from "./brand";
import { RAIL_GROUPS, type NavItem } from "./nav-items";
import { NotificationsPopover } from "./notifications-popover";
import { layoutText, navText } from "@/components/messages";

export function SideRail() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 print:hidden shrink-0 flex-col overflow-y-auto border-r px-3 py-5 lg:flex">
      <div className="mb-6 flex items-center justify-between pl-3">
        <Link to="/" aria-label={layoutText.home}><Brand className="text-lg" /></Link>
        <NotificationsPopover />
      </div>
      <nav aria-label={navText.main} className="space-y-6">
        {RAIL_GROUPS.map((group) => (
          <div key={group.label} role="group" aria-label={group.label}>
            <ul className="space-y-0.5">
              {group.items.map((item) => <li key={item.to}><RailLink {...item} /></li>)}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

function RailLink({ to, label, icon: Icon }: NavItem) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        cn(
          "group flex min-h-11 items-center gap-3 rounded-control px-3 transition-colors duration-150",
          isActive ? "bg-raised font-semibold" : "text-muted-foreground hover:bg-card hover:text-foreground",
        )
      }
    >
      <Icon className="size-5" aria-hidden />
      <span className="flex-1">{label}</span>
      <span className="hidden size-3 rounded-full border-[3.5px] border-phase group-aria-[current=page]:block" />
    </NavLink>
  );
}
