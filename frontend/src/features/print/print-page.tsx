import { Printer } from "lucide-react";
import type { ReactNode } from "react";
import { Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { useLightPrint } from "@/hooks/use-light-print";
import { messages } from "@/i18n";
import { formatDate, todayIso } from "@/utils/format";

const t = messages(
  {
    print: "Print or save as PDF",
    how: "In the print window, choose “Save as PDF” to keep a file.",
    printed: (date: string) => `Printed on ${date}.`,
  },
  {
    print: "Stampa o salva in PDF",
    how: "Nella finestra di stampa scegli “Salva come PDF” per conservare un file.",
    printed: (date) => `Stampato il ${date}.`,
  },
);

interface PrintPageProps {
  title: string;
  /** Pickers for what to print; they stay on screen. */
  controls: ReactNode;
  /** False while the document is loading or empty. */
  ready: boolean;
  /** What the reader must know about this copy: it is printed right after the date. */
  note?: ReactNode;
  children: ReactNode;
}

/** A screen preview that becomes a clean A4 document. Wrap each week in <PrintWeek>. */
export function PrintPage({ title, controls, ready, note, children }: PrintPageProps) {
  useLightPrint();
  return (
    <Page
      title={title}
      actions={
        <Button className="print:hidden" disabled={!ready} onClick={() => window.print()}>
          <Printer aria-hidden /> {t.print}
        </Button>
      }
    >
      <div className="mb-8 space-y-3 print:hidden">
        <div className="flex flex-wrap items-end gap-4">{controls}</div>
        <p className="text-sm text-muted-foreground">{t.how}</p>
      </div>
      {ready && (
        <p className="mb-6 max-w-prose text-sm text-muted-foreground">
          {t.printed(formatDate(todayIso(), "long"))} {note}
        </p>
      )}
      {children}
    </Page>
  );
}

/** Starts on a new sheet, except the first, which follows the document's title. */
export function PrintWeek({ title, detail, children }: { title: string; detail?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="mb-12 not-first:break-before-page print:mb-0">
      <header className="mb-5 break-after-avoid border-b-2 border-foreground pb-2">
        <h2 className="text-2xl">{title}</h2>
        {detail && <div className="text-muted-foreground">{detail}</div>}
      </header>
      {children}
    </section>
  );
}

/** One day of a week: its heading always stays with what follows. */
export function PrintDay({ title, detail, children }: { title: string; detail?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="mb-8">
      <h3 className="mb-3 break-after-avoid text-xl first-letter:uppercase">
        {title}
        {detail && <span className="ml-3 text-base font-normal text-muted-foreground">{detail}</span>}
      </h3>
      {children}
    </section>
  );
}
