"use client";

import { QueryBuilder, type QueryField, type QueryNode, testQuery } from "glowyx-ui";
import { useState } from "react";

const books = [
  { title: "The Long Border", pages: 212, topic: "garden" },
  { title: "Soil and Seed", pages: 340, topic: "garden" },
  { title: "Bread at Home", pages: 188, topic: "kitchen" },
  { title: "A Year of Soup", pages: 256, topic: "kitchen" },
  { title: "Paths and Walls", pages: 304, topic: "garden" },
  { title: "Small Boats", pages: 164, topic: "travel" },
];

const fields: QueryField<(typeof books)[number]>[] = [
  { id: "title", label: "Title", kind: "text" },
  { id: "pages", label: "Pages", kind: "number" },
  {
    id: "topic",
    label: "Topic",
    kind: "choice",
    options: [
      { value: "garden", label: "Garden" },
      { value: "kitchen", label: "Kitchen" },
      { value: "travel", label: "Travel" },
    ],
  },
];

export default function QueryBuilderMatches() {
  const [query, setQuery] = useState<QueryNode>({
    id: "root",
    combinator: "and",
    rules: [
      { id: "rule-1", field: "topic", operator: "is", value: ["garden"] },
      { id: "rule-2", field: "pages", operator: "at-least", value: 250 },
    ],
  });
  const found = books.filter((book) => testQuery(query, book, fields));

  return (
    <div className="grid w-full max-w-2xl gap-4">
      <QueryBuilder
        aria-label="Books"
        size="sm"
        maxDepth={1}
        fields={fields}
        value={query}
        onValueChange={setQuery}
      />
      <div className="grid gap-1 border-border border-t pt-4 text-sm">
        <p className="font-medium">
          {found.length} of {books.length} books
        </p>
        <ul className="grid gap-1 text-muted-foreground">
          {found.map(({ title, pages }) => (
            <li key={title}>
              {title}, {pages} pages
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
