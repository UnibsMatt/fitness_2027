import { Page } from "@/components/layout/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { CatalogueTab, ProductsTab, UsdaTab } from "./components/lookup-tabs";
import { TraceWarning } from "./components/trace-warning";
import { nutritionText } from "./messages";

const text = nutritionText.lookup;
const TABS = [
  { value: "catalogue", label: text.tabs.catalogue, Panel: CatalogueTab },
  { value: "products", label: text.tabs.products, Panel: ProductsTab },
  { value: "usda", label: text.tabs.usda, Panel: UsdaTab },
];

export function FoodLookupPage() {
  return (
    <Page title={text.title} description={text.description}>
      <Tabs defaultValue="catalogue">
        <TabsList className="max-w-md">
          {TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className="px-4">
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
