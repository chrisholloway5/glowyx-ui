"use client";

import { ThemeToggle, useThemeReveal } from "glowyx-ui";

export default function ThemeToggleReveal() {
  const reveal = useThemeReveal();
  return (
    <ThemeToggle
      variant="outline"
      size="lg"
      onValueChange={(theme, { trigger }) =>
        reveal(() => document.documentElement.classList.toggle("dark", theme === "dark"), trigger)
      }
    />
  );
}
