import { Link } from "react-router";
import { EmptyState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { notFoundText as t } from "./messages";

export function NotFoundPage() {
  return (
    <Page title={t.title}>
      <EmptyState
        title={t.heading}
        body={t.body}
        action={<Button asChild><Link to="/">{t.today}</Link></Button>}
      />
    </Page>
  );
}
