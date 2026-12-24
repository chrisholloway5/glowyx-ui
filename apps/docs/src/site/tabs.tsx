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
        // `hidden` keeps a closed panel from the keyboard and from screen readers. `inert` would do so
        // without script too, where the stylesheet shows every panel.
        <TabsContent
          key={item.title}
          value={index}
          // Names the panel where no script switches them (site/no-script-style.tsx).
          data-tab={item.title}
          keepMounted
          inert={false}
          className="rounded-lg"
        >
          {item.content}
        </TabsContent>
      ))}
    </TabsRoot>
  );
}
