"use client";

import { TabsContent, TabsList, TabsSync, TabsTrigger } from "glowyx-ui";
import type { ReactNode } from "react";

export interface CodeTabsProps {
  /** The name of the row, for a screen reader. */
  label: string;
  /** The names of the tabs, and what each of them shows. */
  tabs: readonly { name: string; code: ReactNode }[];
}

/** The same code in several languages. Whoever picks one has it in all places of the handbook, also tomorrow. */
export function CodeTabs({ label, tabs }: CodeTabsProps) {
  const names = tabs.map(({ name }) => name);
  return (
    <TabsSync syncKey="handbook-language" values={names} className="gap-0">
      <TabsList variant="line" size="sm" aria-label={label}>
        {names.map((name) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(({ name, code }) => (
        <TabsContent key={name} value={name} keepMounted className="hidden:hidden">
          {code}
        </TabsContent>
      ))}
    </TabsSync>
  );
}
