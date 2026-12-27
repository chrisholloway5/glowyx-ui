"use client";

import { ThemeMenu, ThemeToggle } from "glowyx-ui";

export default function ThemeToggleWords() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <ThemeToggle defaultValue="dark" showLabel variant="outline" />
      <ThemeMenu
        defaultValue="system"
        showLabel
        variant="secondary"
        label="Design"
        labels={{ light: "Hell", dark: "Dunkel", system: "Wie das Gerät" }}
      />
    </div>
  );
}
