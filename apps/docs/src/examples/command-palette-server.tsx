"use client";

import { CommandPalette, CommandPaletteContent, CommandPaletteTrigger } from "glowyx-ui";
import { useEffect, useState } from "react";

const documents = [
  "Minutes of the May meeting",
  "Minutes of the June meeting",
  "Rules for the shared tools",
  "Plan of the plots",
  "Order for seeds and soil",
  "Rota for watering in August",
].map((label, id) => ({ id, label }));
type Document = (typeof documents)[number];

/** Stands for your own request, such as fetch(`/api/documents?q=${query}`, { signal }). */
async function searchDocuments(query: string, signal: AbortSignal) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  signal.throwIfAborted();
  return documents.filter(({ label }) => label.toLowerCase().includes(query.trim().toLowerCase()));
}

export default function CommandPaletteServer() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Nothing is asked for before somebody opens it.
    if (!open) return;
    const request = new AbortController();
    setLoading(true);
    searchDocuments(query, request.signal).then(
      (result) => {
        setFound(result);
        setLoading(false);
      },
      () => {},
    );
    return () => request.abort();
  }, [open, query]);

  return (
    <CommandPalette open={open} onOpenChange={setOpen}>
      <CommandPaletteTrigger>Search the documents</CommandPaletteTrigger>
      <CommandPaletteContent
        title="Documents"
        placeholder="Search the documents"
        items={found}
        filter={null}
        loading={loading}
        query={query}
        onQueryChange={setQuery}
      />
    </CommandPalette>
  );
}
