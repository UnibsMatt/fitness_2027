# Fiveplate design system

**Idea.** "Plate" is both a weight plate and a dinner plate: five months, five meals a day, five plate colours. Discs with a
centre hole and concentric rings are the one recurring shape. Everything around them stays quiet.

**Surfaces.** Rubber-floor graphite and lifting chalk. Dark is the default; light is optional (`data-theme` on `<html>`, saved in localStorage).

| Token | Dark | Light |
|---|---|---|
| background | #121617 | #e9ece6 |
| card | #1c2122 | #ffffff |
| raised (popover, hover, inset) | #272e2f | #dfe3dc |
| border | #333b3c | #cdd3ca |
| foreground | #eef0ea | #161b1b |
| muted-foreground | #a3ada9 | #56605c |
| primary / on primary | #eef0ea / #121617 | #161b1b / #ffffff |
| destructive | #f0705f | #b3261e |

**Phase colours**, after competition plates. Always shown with a label, never colour alone.
Dark: 1 green #2f9e63, 2 yellow #c98d0a, 3 blue #3f7fe0, 4 red #e0483e, 5 violet #8d79c9.
Light: 1 #14703f, 2 #b97a00, 3 #2f6bd0, 4 #cf3a31, 5 #7a63bd.
`--phase` is the current month's colour and the only accent on a screen; `[data-phase="3"]` sets it. Buttons are chalk, not coloured.

**Type.** Archivo Variable with its width axis: headings and big numerals at `font-stretch: 125%`, weight 750, line-height 1.05,
letter-spacing -0.01em. Body: Hanken Grotesk Variable, 16px. Tabular numerals in timers, sets and tables. Both self-hosted
through @fontsource-variable. Sentence case everywhere. Nothing under 13px. No uppercase eyebrows, 01/02/03, gradients on text,
glows, emoji, accent bars on card edges, or grids of identical stat tiles.

**Shape.** Cards 14px radius, 1px border, no shadow in dark. Controls 10px, at least 44px tall on touch. Discs are full circles.

**Signature components** (`src/components/plates/`)
- `BarbellProgress`: a bar whose sleeve carries 20 plates, one per week. Finished weeks are filled with their phase colour, the
  current one is ringed, upcoming ones are outlines, deload weeks are smaller plates. Used on the dashboard and challenge page.
- `DishPlate`: a dinner plate drawn from a recipe's `colors` (ingredient colour and share). Stands in when a recipe has no photo.
- `ProgressDisc`: a weight plate whose outer ring fills to a ratio, with a value in the middle.

**Motion.** 150-250ms ease-out; plates slide onto the bar once on load; a set logged fills with a short press. Off under `prefers-reduced-motion`.

**Layout.** Left rail from 1024px; bottom tab bar below (Today, Training, Food, Progress, More) with safe-area padding. Works at
360px with no sideways scroll. Content up to 1200px.

**Voice.** Plain, warm, brief. Say what happens next. Rest is part of the plan, never a failure: a missed workout is "Not done", not a red alarm.
Loading is a skeleton, every empty state says what to do, every error offers a retry.
