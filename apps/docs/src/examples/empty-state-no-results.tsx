"use client";

import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  Input,
} from "glowyx-ui";
import { SearchX } from "lucide-react";
import { useRef, useState } from "react";

const people = ["Ana Silva", "Ben Okafor", "Chloé Martin", "Dev Patel", "Emma Larsen"];

export default function EmptyStateNoResults() {
  const [term, setTerm] = useState("Olsen");
  const input = useRef<HTMLInputElement>(null);
  const found = people.filter((name) => name.toLowerCase().includes(term.trim().toLowerCase()));

  function clear() {
    setTerm("");
    // The button goes away with the empty state, and the focus would go with it.
    input.current?.focus();
  }

  return (
    <div className="flex h-80 w-full max-w-md flex-col gap-3">
      <Input
        ref={input}
        type="search"
        aria-label="Search people"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
      />
      {found.length > 0 ? (
        <ul className="divide-y divide-border">
          {found.map((name) => (
            <li key={name} className="py-2.5 text-sm">
              {name}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState live>
          <EmptyStateMedia>
            <SearchX />
          </EmptyStateMedia>
          <EmptyStateTitle>Nobody called “{term.trim()}”</EmptyStateTitle>
          <EmptyStateDescription>
            Check the spelling, or search for a part of the name.
          </EmptyStateDescription>
          <EmptyStateActions>
            <Button variant="outline" size="sm" onClick={clear}>
              Clear search
            </Button>
          </EmptyStateActions>
        </EmptyState>
      )}
    </div>
  );
}
