import { useEffect, type ReactNode } from "react";
import { Brand } from "@/components/layout/brand";
import { LanguageChoice } from "@/components/language-choice";
import { switchLocale } from "@/i18n";

interface AuthShellProps {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, intro, children, footer }: AuthShellProps) {
  useEffect(() => {
    document.title = `${title} | Fiveplate`;
  }, [title]);
  return (
    <div className="grid min-h-dvh overflow-x-clip lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative h-44 overflow-hidden lg:order-2 lg:h-auto">
        <BigPlate />
      </div>
      <main className="mx-auto flex w-full max-w-md flex-col justify-center px-5 pt-6 pb-12 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 lg:mb-12">
          <Brand />
          <LanguageChoice compact onPick={(next) => switchLocale(next, { pending: true })} />
        </div>
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {intro && <div className="mt-3 text-muted-foreground">{intro}</div>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-8 text-muted-foreground">{footer}</div>}
      </main>
    </div>
  );
}

/** One plate, five rings, one per month: larger than the screen and cropped by it. */
function BigPlate() {
  return (
    <svg
      viewBox="0 0 400 400"
      aria-hidden="true"
      className="absolute top-[-14rem] right-[-9rem] size-[30rem] lg:top-1/2 lg:right-auto lg:left-[12%] lg:size-[max(62rem,118vh)] lg:-translate-y-1/2"
    >
      {[1, 2, 3, 4, 5].map((phase) => (
        <circle key={phase} cx="200" cy="200" r={205 - phase * 27} fill="none" stroke={`var(--plate-${phase})`} strokeWidth="24" />
      ))}
      <circle cx="200" cy="200" r="50" fill="var(--card)" stroke="var(--border)" />
      <circle cx="200" cy="200" r="24" fill="var(--background)" stroke="var(--control-border)" strokeWidth="3" />
    </svg>
  );
}
