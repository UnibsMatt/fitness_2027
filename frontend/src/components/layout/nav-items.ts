import {
  BookOpen, CalendarDays, ClipboardCheck, CookingPot, Disc3, Dumbbell, LineChart, Settings, ShoppingBasket, Sun, User, UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { navText as t } from "@/components/messages";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const RAIL_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: t.plan,
    items: [
      { to: "/", label: t.today, icon: Sun },
      { to: "/challenge", label: t.challenge, icon: Disc3 },
      { to: "/training", label: t.training, icon: CalendarDays },
      { to: "/progress", label: t.progress, icon: LineChart },
    ],
  },
  {
    label: t.food,
    items: [
      { to: "/nutrition", label: t.meals, icon: UtensilsCrossed },
      { to: "/recipes", label: t.recipes, icon: BookOpen },
      { to: "/prep", label: t.prep, icon: CookingPot },
      { to: "/shopping", label: t.shopping, icon: ShoppingBasket },
    ],
  },
  {
    label: t.you,
    items: [
      { to: "/profile", label: t.profile, icon: User },
      { to: "/settings", label: t.settings, icon: Settings },
    ],
  },
];

export const TAB_ITEMS: NavItem[] = [
  { to: "/", label: t.today, icon: Sun },
  { to: "/training", label: t.training, icon: Dumbbell },
  { to: "/nutrition", label: t.food, icon: UtensilsCrossed },
  { to: "/progress", label: t.progress, icon: LineChart },
];

export const MORE_ITEMS: NavItem[] = [
  { to: "/challenge", label: t.challenge, icon: Disc3 },
  { to: "/recipes", label: t.recipes, icon: BookOpen },
  { to: "/prep", label: t.prep, icon: CookingPot },
  { to: "/shopping", label: t.shopping, icon: ShoppingBasket },
  { to: "/review", label: t.review, icon: ClipboardCheck },
  { to: "/profile", label: t.profile, icon: User },
  { to: "/settings", label: t.settings, icon: Settings },
];
