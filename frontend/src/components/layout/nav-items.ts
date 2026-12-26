import {
  BookOpen, CalendarDays, ClipboardCheck, CookingPot, Disc3, Dumbbell, LineChart, Settings, ShoppingBasket, Sun, User, UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const RAIL_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Plan",
    items: [
      { to: "/", label: "Today", icon: Sun },
      { to: "/challenge", label: "Challenge", icon: Disc3 },
      { to: "/training", label: "Training", icon: CalendarDays },
      { to: "/progress", label: "Progress", icon: LineChart },
    ],
  },
  {
    label: "Food",
    items: [
      { to: "/nutrition", label: "Meals", icon: UtensilsCrossed },
      { to: "/recipes", label: "Recipes", icon: BookOpen },
      { to: "/prep", label: "Sunday prep", icon: CookingPot },
      { to: "/shopping", label: "Shopping", icon: ShoppingBasket },
    ],
  },
  {
    label: "You",
    items: [
      { to: "/profile", label: "Profile", icon: User },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const TAB_ITEMS: NavItem[] = [
  { to: "/", label: "Today", icon: Sun },
  { to: "/training", label: "Training", icon: Dumbbell },
  { to: "/nutrition", label: "Food", icon: UtensilsCrossed },
  { to: "/progress", label: "Progress", icon: LineChart },
];

export const MORE_ITEMS: NavItem[] = [
  { to: "/challenge", label: "Challenge", icon: Disc3 },
  { to: "/recipes", label: "Recipes", icon: BookOpen },
  { to: "/prep", label: "Sunday prep", icon: CookingPot },
  { to: "/shopping", label: "Shopping", icon: ShoppingBasket },
  { to: "/review", label: "Weekly review", icon: ClipboardCheck },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
];
