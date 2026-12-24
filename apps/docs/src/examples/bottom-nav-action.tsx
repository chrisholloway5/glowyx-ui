"use client";

import { BottomNav, BottomNavAction, BottomNavItem } from "glowyx-ui";
import { BookOpen, ChartNoAxesColumn } from "lucide-react";
import { useRef, useState } from "react";

export default function BottomNavActionExample() {
  const screen = useRef<HTMLDivElement>(null);
  const [entries, setEntries] = useState(["First swim of the year", "Rain all day, and soup"]);
  return (
    <div
      ref={screen}
      className="flex h-80 w-full max-w-xs flex-col overflow-y-auto rounded-2xl border border-border bg-background"
    >
      <div className="flex-1 p-4">
        <h3 className="font-semibold text-xl">Diary</h3>
        <ul className="mt-2 divide-y divide-border">
          {entries.map((entry) => (
            <li key={entry} className="py-3 text-sm">
              {entry}
            </li>
          ))}
        </ul>
      </div>
      <BottomNav defaultValue="diary" target={screen} hideFrom={null}>
        <BottomNavItem value="diary" label="Diary" icon={<BookOpen />} />
        <BottomNavAction
          label="New entry"
          onClick={() => setEntries((now) => [`Entry number ${now.length + 1}`, ...now])}
        />
        <BottomNavItem value="year" label="Year" icon={<ChartNoAxesColumn />} />
      </BottomNav>
    </div>
  );
}
