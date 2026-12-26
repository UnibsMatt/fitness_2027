import { Link } from "react-router";
import { EmptyState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <Page title="Page not found">
      <EmptyState
        title="Nothing racked here"
        body="The address may be mistyped, or the page has moved."
        action={<Button asChild><Link to="/">Go to today</Link></Button>}
      />
    </Page>
  );
}
