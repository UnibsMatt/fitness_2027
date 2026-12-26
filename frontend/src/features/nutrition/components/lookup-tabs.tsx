import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useFoods, useProducts, useUsda } from "../hooks";
import { useDebounced } from "../use-debounced";
import { FoodDot, FoodResult } from "./food-result";
import { LookupResults } from "./lookup-results";
import { LookupSearch } from "./lookup-search";
import { SaveFoodButton } from "./save-food-button";

const SOURCE = { usda: "USDA", open_food_facts: "Open Food Facts" } as const;

export function CatalogueTab() {
  const [text, setText] = useState("");
  const foods = useFoods(useDebounced(text.trim()));
  return (
    <>
      <div className="max-w-xl">
        <Label htmlFor="catalogue-search">Food name, in English or Italian</Label>
        <Input
          id="catalogue-search"
          type="search" maxLength={60}
          className="mt-2"
          placeholder="Chickpeas"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <LookupResults query={foods} asked source="The catalogue" intro="">
        {(food) => (
          <FoodResult
            key={food.id}
            name={food.name}
            detail={food.name_it}
            source={`Data from ${SOURCE[food.source]}`}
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
      <LookupSearch label="Product name or barcode number" placeholder="Wholewheat pasta, or 8001234567890" onSearch={setAsked} />
      <LookupResults
        query={products}
        asked={asked !== ""}
        source="Open Food Facts"
        intro="Packaged products from Open Food Facts, a public database that shoppers fill in. For the exact product, type the digits under its barcode."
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
      <LookupSearch label="Food name, in English" placeholder="Lentils, cooked" onSearch={setAsked} />
      <LookupResults
        query={foods}
        asked={asked !== ""}
        source="USDA FoodData Central"
        intro="Basic foods from the US Department of Agriculture. It is good for nutrition figures, but it doesn't list allergens."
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
