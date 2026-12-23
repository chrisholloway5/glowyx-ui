"use client";

import { TabsContent, TabsList, Tabs as TabsRoot, TabsTrigger } from "glowyx-ui";
import type { ReactNode } from "react";

export interface TabItem {
  title: string;
  content: ReactNode;
}

/**
 * The docs' tabs, built on the library's Tabs: arrow keys, Home and End move between tabs and
 * show each panel, and every panel stays in the static HTML.
 */
export function Tabs({ label, items }: { label: string; items: TabItem[] }) {
  return (
    <TabsRoot defaultValue={0}>
      <TabsList aria-label={label}>
        {items.map((item, index) => (
          <TabsTrigger key={item.title} value={index}>
            {item.title}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item, index) => (
        <TabsContent key={item.title} value={index} keepMounted className="rounded-lg">
          {item.content}
        </TabsContent>
      ))}
    </TabsRoot>
  );
}
