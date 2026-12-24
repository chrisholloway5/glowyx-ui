"use client";

import { Field, FieldLabel, Input, useDebouncedValue } from "glowyx-ui";
import { useEffect, useState } from "react";

const plants = [
  "Aster",
  "Bluebell",
  "Campion",
  "Cornflower",
  "Foxglove",
  "Heather",
  "Honeysuckle",
  "Lavender",
  "Meadowsweet",
  "Primrose",
  "Rosemary",
  "Wild rose",
];

/** Stands in for your server. Like fetch, it gives up when the signal says so. */
function search(text: string, signal: AbortSignal) {
  return new Promise<string[]>((resolve, reject) => {
    const timer = setTimeout(
      () => resolve(plants.filter((name) => name.toLowerCase().includes(text.toLowerCase()))),
      400,
    );
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export default function UseDebouncedValueBasic() {
  const [text, setText] = useState("");
  const query = useDebouncedValue(text.trim(), 300);
  const [found, setFound] = useState({ query: "", names: plants });
  const [keys, setKeys] = useState(0);
  const [searches, setSearches] = useState(0);

  useEffect(() => {
    if (query === found.query) return;
    // Without this, a slow old answer could take the place of the new one.
    const request = new AbortController();
    setSearches((count) => count + 1);
    search(query, request.signal).then(
      (names) => setFound({ query, names }),
      () => {},
    );
    return () => request.abort();
  }, [query, found.query]);

  const waiting = text.trim() !== found.query;

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Find a plant</FieldLabel>
        <Input
          type="search"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setKeys((count) => count + 1);
          }}
        />
      </Field>
      <ul
        aria-label="Plants"
        aria-busy={waiting}
        className="grid min-h-44 grid-cols-2 content-start gap-x-4 gap-y-2 text-sm aria-busy:text-muted-foreground"
      >
        {found.names.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <p role="status" className="text-muted-foreground text-sm">
        {found.names.length === 1 ? "1 plant" : `${found.names.length} plants`}
      </p>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Changes to the text</dt>
          <dd className="font-semibold text-lg tabular-nums">{keys}</dd>
        </div>
        <div className="rounded-lg border border-border p-3">
          <dt className="text-muted-foreground">Searches sent</dt>
          <dd className="font-semibold text-lg tabular-nums">{searches}</dd>
        </div>
      </dl>
    </div>
  );
}
