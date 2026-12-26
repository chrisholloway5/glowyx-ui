"use client";

import {
  Button,
  EmptyListIllustration,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "glowyx-ui";
import { PlusIcon } from "lucide-react";
import { useState } from "react";

const names = ["Garden plan", "Budget 2027", "Trip to Bergen"];

export default function EmptyIllustrationsFirstUse() {
  const [lists, setLists] = useState<string[]>([]);
  const add = () => setLists([...lists, names[lists.length % names.length] ?? "New list"]);

  return (
    <section
      aria-labelledby="your-lists"
      className="flex min-h-96 w-full max-w-md flex-col gap-4 rounded-xl border border-border p-5"
    >
      <div className="flex min-h-10 items-center justify-between gap-4">
        <h2 id="your-lists" className="font-semibold">
          Your lists
        </h2>
        {/* One place to add at a time: here once there is a list, below until then. */}
        {lists.length > 0 && (
          <Button autoFocus variant="outline" size="sm" onClick={add}>
            <PlusIcon /> New list
          </Button>
        )}
      </div>
      {lists.length > 0 ? (
        <ul className="divide-y divide-border">
          {lists.map((name, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: lists are only added at the end
            <li key={at} className="py-3 text-sm">
              {name}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>
          <EmptyStateMedia variant="bare">
            <EmptyListIllustration animated />
          </EmptyStateMedia>
          <EmptyStateTitle>No lists yet</EmptyStateTitle>
          <EmptyStateDescription>
            A list holds what belongs together: a plan, a shopping list, a trip.
          </EmptyStateDescription>
          <EmptyStateActions>
            <Button onClick={add}>Start your first list</Button>
          </EmptyStateActions>
        </EmptyState>
      )}
    </section>
  );
}
