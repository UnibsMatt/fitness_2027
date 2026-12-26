import { createBrowserRouter, type RouteObject } from "react-router";
import { RouteError } from "@/app/route-error";
import { AppLayout } from "@/components/layout/app-layout";
import { NotFoundPage } from "./not-found";
import { GuestOnly, NeedsOnboarding, SignedIn } from "./guards";
import { lazyPage } from "./lazy-page";

const guestPages: RouteObject[] = [
  { path: "/login", element: lazyPage(() => import("@/features/auth/pages/login-page"), "LoginPage") },
  { path: "/register", element: lazyPage(() => import("@/features/auth/pages/register-page"), "RegisterPage") },
];

const appPages: RouteObject[] = [
  { index: true, element: lazyPage(() => import("@/features/dashboard/dashboard-page"), "DashboardPage") },
  { path: "/profile", element: lazyPage(() => import("@/features/profile/profile-page"), "ProfilePage") },
  { path: "/settings", element: lazyPage(() => import("@/features/profile/settings-page"), "SettingsPage") },
  { path: "/challenge", element: lazyPage(() => import("@/features/challenges/challenge-page"), "ChallengePage") },
  { path: "/training", element: lazyPage(() => import("@/features/training/calendar-page"), "CalendarPage") },
  { path: "/training/workouts/:id", element: lazyPage(() => import("@/features/training/workout-page"), "WorkoutPage") },
  { path: "/training/exercises", element: lazyPage(() => import("@/features/training/exercise-library-page"), "ExerciseLibraryPage") },
  { path: "/training/exercises/:id", element: lazyPage(() => import("@/features/training/exercise-page"), "ExercisePage") },
  { path: "/nutrition", element: lazyPage(() => import("@/features/nutrition/meal-plan-page"), "MealPlanPage") },
  { path: "/nutrition/exclusions", element: lazyPage(() => import("@/features/nutrition/exclusions-page"), "ExclusionsPage") },
  { path: "/nutrition/lookup", element: lazyPage(() => import("@/features/nutrition/food-lookup-page"), "FoodLookupPage") },
  { path: "/nutrition/meals/:id", element: lazyPage(() => import("@/features/nutrition/meal-page"), "MealPage") },
  { path: "/recipes", element: lazyPage(() => import("@/features/recipes/recipes-page"), "RecipesPage") },
  { path: "/recipes/:id", element: lazyPage(() => import("@/features/recipes/recipe-page"), "RecipePage") },
  { path: "/prep", element: lazyPage(() => import("@/features/meal-preparation/prep-page"), "PrepPage") },
  { path: "/shopping", element: lazyPage(() => import("@/features/shopping/shopping-page"), "ShoppingPage") },
  { path: "/print/training", element: lazyPage(() => import("@/features/print/training-print-page"), "TrainingPrintPage") },
  { path: "/print/recipes", element: lazyPage(() => import("@/features/print/recipes-print-page"), "RecipesPrintPage") },
  { path: "/progress", element: lazyPage(() => import("@/features/progress/progress-page"), "ProgressPage") },
  { path: "/progress/report", element: lazyPage(() => import("@/features/progress/report-page"), "ReportPage") },
  { path: "/review", element: lazyPage(() => import("@/features/progress/review-page"), "ReviewPage") },
  { path: "/review/:week", element: lazyPage(() => import("@/features/progress/review-page"), "ReviewPage") },
];

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      { element: <GuestOnly />, children: guestPages },
      // Reachable signed in or out: a reset link may be opened anywhere.
      { path: "/forgot-password", element: lazyPage(() => import("@/features/auth/pages/forgot-password-page"), "ForgotPasswordPage") },
      { path: "/reset-password", element: lazyPage(() => import("@/features/auth/pages/reset-password-page"), "ResetPasswordPage") },
      {
        element: <NeedsOnboarding />,
        children: [{ path: "/onboarding", element: lazyPage(() => import("@/features/onboarding/onboarding-page"), "OnboardingPage") }],
      },
      {
        element: <SignedIn />,
        children: [
          {
            element: <AppLayout />,
            children: [{ errorElement: <RouteError />, children: [...appPages, { path: "*", element: <NotFoundPage /> }] }],
          },
        ],
      },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
