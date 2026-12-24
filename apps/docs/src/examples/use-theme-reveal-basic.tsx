"use client";

import { Button, ThemeIcon, useThemeReveal } from "glowyx-ui";

export default function UseThemeRevealBasic() {
  const reveal = useThemeReveal();
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Switch between light and dark"
      onClick={(event) =>
        reveal(() => document.documentElement.classList.toggle("dark"), event.currentTarget)
      }
    >
      <ThemeIcon />
    </Button>
  );
}
