import { Search } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { nutritionText } from "../messages";

interface LookupSearchProps {
  label: string;
  placeholder: string;
  onSearch: (text: string) => void;
}

/** Outside sources are asked only when the user submits, never on each key. */
export function LookupSearch({ label, placeholder, onSearch }: LookupSearchProps) {
  const id = useId();
  const [text, setText] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() !== "") onSearch(text.trim());
  };
  return (
    <form role="search" onSubmit={submit} className="max-w-xl">
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-2 flex gap-2">
        <Input
          id={id}
          type="search" maxLength={60}
         
          placeholder={placeholder}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit">
          <Search aria-hidden /> {nutritionText.lookup.search}
        </Button>
      </div>
    </form>
  );
}
