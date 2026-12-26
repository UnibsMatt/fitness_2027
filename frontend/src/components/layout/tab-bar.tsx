import { Ellipsis } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/utils/cn";
import { MORE_ITEMS, TAB_ITEMS, type NavItem } from "./nav-items";
import { navText } from "@/components/messages";

const TAB = "flex min-h-14 w-full min-w-0 flex-col items-center justify-center gap-0.5 text-xs transition-colors duration-150 -outline-offset-2";

export function TabBar() {
  return (
    <nav aria-label={navText.main} className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-safe lg:hidden print:hidden">
      <ul className="grid grid-cols-5">
        {TAB_ITEMS.map((item) => <li key={item.to}><TabLink {...item} /></li>)}
        <li><MoreSheet /></li>
      </ul>
    </nav>
  );
}

function IconDisc({ active, icon: Icon }: { active: boolean; icon: NavItem["icon"] }) {
  return (
    <span className={cn("flex size-7 items-center justify-center rounded-full", active && "ring-2 ring-phase")}>
      <Icon className="size-[18px]" aria-hidden />
    </span>
  );
}

function TabLink({ to, label, icon }: NavItem) {
  return (
    <NavLink to={to} end={to === "/"} className={({ isActive }) => cn(TAB, isActive ? "font-semibold" : "text-muted-foreground")}>
      {({ isActive }) => (
        <>
          <IconDisc active={isActive} icon={icon} />
          {label}
        </>
      )}
    </NavLink>
  );
}

function MoreSheet() {
  const { pathname } = useLocation();
  const active = MORE_ITEMS.some((item) => pathname.startsWith(item.to));
  return (
    <Sheet>
      <SheetTrigger className={cn(TAB, active ? "font-semibold" : "text-muted-foreground")}>
        <IconDisc active={active} icon={Ellipsis} />
        {navText.more}
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>{navText.more}</SheetTitle>
          <SheetDescription className="sr-only">{navText.otherPages}</SheetDescription>
        </SheetHeader>
        <nav aria-label={navText.more}>
          <ul className="grid grid-cols-1 gap-x-4 min-[420px]:grid-cols-2">
            {MORE_ITEMS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <SheetClose asChild>
                  <NavLink to={to} className="flex min-h-12 items-center gap-3 rounded-control px-2 hover:bg-raised aria-[current=page]:font-semibold">
                    <Icon className="size-5 text-muted-foreground" aria-hidden />
                    {label}
                  </NavLink>
                </SheetClose>
              </li>
            ))}
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
