"use client";

import { Input } from "glowyx-ui";
import type { ReactNode } from "react";

/** The line over a list that stays in sight: a field for words, and what else belongs there. */
export function FilterBar({
  label,
  value,
  onValueChange,
  onFocus,
  children,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** When the names it goes through are worth fetching. */
  onFocus: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="filter-bar">
      <Input
        type="search"
        aria-label={label}
        placeholder="Name or job"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onValueChange={onValueChange}
        onFocus={onFocus}
        data-needs-script=""
        className="min-w-0 flex-1 sm:max-w-60"
      />
      {children}
    </div>
  );
}
