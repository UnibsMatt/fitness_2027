import { Printer } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { messages } from "@/i18n";

const t = messages({ print: "Print or PDF" }, { print: "Stampa o PDF" });

/** Opens one of the printable documents. */
export function PrintLink({ to }: { to: string }) {
  return (
    <Button asChild variant="outline">
      <Link to={to}>
        <Printer aria-hidden /> {t.print}
      </Link>
    </Button>
  );
}
