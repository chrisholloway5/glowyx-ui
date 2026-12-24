"use client";

import { Button, Input, Label, Switch, useAsyncOptions } from "glowyx-ui";
import { useState } from "react";

const books = [
  "Bread at Home",
  "Building with Clay",
  "Coastal Birds",
  "Cooking for Two",
  "Fifty Short Walks",
  "Gardens in the Shade",
  "Knots and Ropes",
  "Maps of the North",
  "Mending Clothes",
  "Night Skies",
  "Pickles and Jams",
  "Wood Stoves",
];
const pageSize = 4;

export default function UseAsyncOptionsPages() {
  const [failing, setFailing] = useState(false);
  const { items, status, hasMore, loadMore, retry, query, setQuery, onOpenChange, statusText } =
    useAsyncOptions({
      // Stands in for your server, which gives four books at a time.
      load: async ({ query, cursor }) => {
        await new Promise((resolve) => setTimeout(resolve, 700));
        if (failing) throw new Error("offline");
        const found = books.filter((book) => book.toLowerCase().includes(query.toLowerCase()));
        const start = Number(cursor ?? 0);
        const end = start + pageSize;
        return {
          items: found.slice(start, end),
          cursor: end < found.length ? String(end) : null,
        };
      },
    });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Label htmlFor="book">Find a book</Label>
      <Input
        id="book"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => onOpenChange(true)}
      />
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {statusText}
      </p>
      <ul className="divide-y divide-border text-sm">
        {items.map((book) => (
          <li key={book} className="py-2">
            {book}
          </li>
        ))}
      </ul>
      {status === "error" ? (
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      ) : (
        hasMore && (
          <Button variant="outline" loading={status === "loading-more"} onClick={loadMore}>
            Show more
          </Button>
        )
      )}
      <Label>
        <Switch checked={failing} onCheckedChange={setFailing} />
        Let the server fail
      </Label>
    </div>
  );
}
