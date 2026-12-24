"use client";

import { findText, Input, Label, SearchHighlight } from "glowyx-ui";
import { useDeferredValue, useState } from "react";

const recipes = [
  "Crème brûlée with orange",
  "Creamed leeks on toast",
  "Café de olla",
  "Tomato and orange salad",
  "Toasted oats with apple",
];

export default function SearchHighlightResults() {
  const [query, setQuery] = useState("cre");
  // Typing stays quick in a long list: the marks may come a moment later.
  const shown = useDeferredValue(query);
  const words = shown.split(" ").filter(Boolean);
  const found = recipes.filter((name) => words.every((word) => findText(name, word).length > 0));

  return (
    <div className="grid w-full max-w-sm gap-3">
      <Label htmlFor="recipe-search">Search the recipes</Label>
      <Input
        id="recipe-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p role="status" className="text-muted-foreground text-sm">
        {found.length === 1 ? "1 recipe" : `${found.length} recipes`}
      </p>
      <ul className="grid gap-2">
        {found.map((name) => (
          <li key={name}>
            <SearchHighlight query={shown}>{name}</SearchHighlight>
          </li>
        ))}
      </ul>
    </div>
  );
}
