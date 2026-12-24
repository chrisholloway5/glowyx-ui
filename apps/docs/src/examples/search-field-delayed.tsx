"use client";

import { Field, FieldLabel, SearchField } from "glowyx-ui";
import { useRef, useState } from "react";

const books = [
  "A Field Guide to Clouds",
  "Bread for Beginners",
  "Clouds over the Harbour",
  "The Bread Book",
  "The Quiet Garden",
];

// Stands in for your server.
async function findBooks(query: string) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return books.filter((book) => book.toLowerCase().includes(query.toLowerCase()));
}

export default function SearchFieldDelayed() {
  const [found, setFound] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const last = useRef("");

  async function search(query: string) {
    last.current = query;
    setLoading(query !== "");
    const answer = query ? await findBooks(query) : null;
    // A slow answer must not replace a newer one.
    if (last.current !== query) return;
    setFound(answer);
    setLoading(false);
  }

  const result = found
    ? `${found.length} ${found.length === 1 ? "book" : "books"}`
    : "Try bread or clouds.";

  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Search the library</FieldLabel>
      <SearchField
        delay={300}
        onSearch={search}
        loading={loading}
        resultText={found ? result : undefined}
      />
      <p className="text-muted-foreground text-sm">{result}</p>
      <ul className="flex min-h-20 flex-col gap-2 text-sm">
        {found?.map((book) => (
          <li key={book}>{book}</li>
        ))}
      </ul>
    </Field>
  );
}
