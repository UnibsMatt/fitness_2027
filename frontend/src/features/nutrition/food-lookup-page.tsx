import { Page } from "@/components/layout/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { CatalogueTab, ProductsTab, UsdaTab } from "./components/lookup-tabs";
import { TraceWarning } from "./components/trace-warning";

const TABS = [
  { value: "catalogue", label: "Catalogue", Panel: CatalogueTab },
  { value: "products", label: "Products", Panel: ProductsTab },
  { value: "usda", label: "USDA", Panel: UsdaTab },
];

export function FoodLookupPage() {
  return (
    <Page title="Look up a food" description="What is in it, where the figures come from, and whether it fits your rules.">
      <Tabs defaultValue="catalogue">
        <TabsList className="h-auto">
          {TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className="min-h-11 px-4">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TABS.map(({ value, Panel }) => (
          <TabsContent key={value} value={value} className="pt-5">
            <Panel />
          </TabsContent>
        ))}
      </Tabs>
      <TraceWarning className="mt-6" />
    </Page>
  );
}
