import type { RecipeSummary } from "@/types/api";

interface DishPlateProps {
  colors: RecipeSummary["colors"];
  size?: number | string;
}

const GAP = 1.6; // percent of the circle left between two foods

/** A dinner plate with one helping per main ingredient, sized by its share. Decorative: always sits next to the recipe title. */
export function DishPlate({ colors, size = 96 }: DishPlateProps) {
  const total = colors.reduce((sum, item) => sum + item.share, 0) || 1;
  const gap = colors.length > 1 ? GAP : 0;
  const helpings = colors.map((item, index) => {
    const start = colors.slice(0, index).reduce((sum, previous) => sum + previous.share, 0);
    return { color: item.color, start: (start / total) * 100, length: (item.share / total) * 100, width: 20 + ((index * 3) % 5) };
  });
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="shrink-0">
      <circle cx="50" cy="50" r="49" fill="var(--dish)" stroke="var(--dish-rim)" />
      <circle cx="50" cy="50" r="37.5" fill="none" stroke="var(--dish-rim)" strokeWidth="1.5" />
      <g transform="rotate(-90 50 50)">
        {helpings.map((helping, index) => (
          <circle
            key={index}
            cx="50"
            cy="50"
            r={10 + helping.width / 2}
            fill="none"
            stroke={helping.color}
            strokeWidth={helping.width}
            pathLength={100}
            strokeDasharray={`${Math.max(0.5, helping.length - gap)} 100`}
            strokeDashoffset={-helping.start}
          />
        ))}
      </g>
      <circle cx="50" cy="50" r="6" fill="none" stroke="var(--dish-rim)" strokeWidth="1.5" />
    </svg>
  );
}
