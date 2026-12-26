"use client";

import { TabsContent, TabsList, Tabs as TabsRoot, TabsTrigger } from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { wear } from "./looks";
import { TabOpened } from "./tab-opened";

export interface TabItem {
  title: string;
  content: ReactNode;
}

/**
 * The docs' tabs, built on the library's Tabs: arrow keys, Home and End move between tabs and
 * show each panel, and every panel stays in the static HTML.
 */
export function Tabs({ label, items }: { label: string; items: TabItem[] }) {
  const [opened, setOpened] = useState<readonly number[]>([0]);
  return (
    <TabsRoot
      defaultValue={0}
      onValueChange={(value: number) =>
        setOpened((before) => (before.includes(value) ? before : [...before, value]))
      }
    >
      <TabsList {...wear("look-tabs")} aria-label={label}>
        {items.map((item, index) => (
          <TabsTrigger key={item.title} {...wear("look-tab")} value={index}>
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
          {...wear("look-tab-panel")}
        >
          <TabOpened value={opened.includes(index)}>{item.content}</TabOpened>
        </TabsContent>
      ))}
    </TabsRoot>
  );
}
