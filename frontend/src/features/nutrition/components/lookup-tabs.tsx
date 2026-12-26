import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useFoods, useProducts, useUsda } from "../hooks";
import { nutritionText } from "../messages";
import { useDebounced } from "../use-debounced";
import { FoodDot, FoodResult } from "./food-result";
import { LookupResults } from "./lookup-results";
import { LookupSearch } from "./lookup-search";
import { SaveFoodButton } from "./save-food-button";

const SOURCE = { usda: "USDA", open_food_facts: "Open Food Facts" } as const;

const labels = nutritionText.lookup;

export function CatalogueTab() {
  const [text, setText] = useState("");
  const foods = useFoods(useDebounced(text.trim()));
  return (
    <>
      <div className="max-w-xl">
        <Label htmlFor="catalogue-search">{labels.catalogueLabel}</Label>
        <Input
          id="catalogue-search"
          type="search" maxLength={60}
          className="mt-2"
          placeholder={labels.cataloguePlaceholder}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <LookupResults query={foods} asked source={labels.catalogueName} intro="">
        {(food) => (
          <FoodResult
            key={food.id}
            name={food.name}
            detail={food.name_it === food.name ? "" : food.name_it}
            source={labels.dataFrom(SOURCE[food.source])}
            allergens={food.allergens}
            verified={food.allergens_verified}
            nutrients={food.per_100g}
            blockedBy={food.blocked_by}
            picture={<FoodDot color={food.color} />}
          />
        )}
      </LookupResults>
    </>
  );
}

export function ProductsTab() {
  const [asked, setAsked] = useState("");
  const products = useProducts(asked);
  return (
    <>
      <LookupSearch label={labels.productsLabel} placeholder={labels.productsPlaceholder} onSearch={setAsked} />
      <LookupResults
        query={products}
        asked={asked !== ""}
        source="Open Food Facts"
        intro={labels.productsIntro}
      >
        {(product) => (
          <FoodResult
            key={product.barcode}
            name={product.name}
            detail={product.brand ?? ""}
            source={`Open Food Facts, ${product.barcode}`}
            allergens={product.allergens}
            verified={product.allergens_verified}
            nutrients={product.per_100g}
            blockedBy={product.blocked_by}
            ingredients={product.ingredients_text}
            picture={
              product.image_url ? (
                <img src={product.image_url} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg bg-white object-contain" />
              ) : (
                <FoodDot color="var(--raised)" />
              )
            }
            action={
              product.blocked_by.length === 0 && (
                <SaveFoodButton source="products" id={product.barcode} name={product.name} />
              )
            }
          />
        )}
      </LookupResults>
    </>
  );
}

export function UsdaTab() {
  const [asked, setAsked] = useState("");
  const foods = useUsda(asked);
  return (
    <>
      <LookupSearch label={labels.usdaLabel} placeholder={labels.usdaPlaceholder} onSearch={setAsked} />
      <LookupResults
        query={foods}
        asked={asked !== ""}
        source="USDA FoodData Central"
        intro={labels.usdaIntro}
      >
        {(food) => (
          <FoodResult
            key={food.external_id}
            name={food.name}
            detail=""
            source="USDA FoodData Central"
            allergens={null}
            verified={false}
            nutrients={food.per_100g}
            blockedBy={[]}
            picture={<FoodDot color="var(--raised)" />}
            action={<SaveFoodButton source="usda" id={food.external_id} name={food.name} />}
          />
        )}
      </LookupResults>
    </>
  );
}
