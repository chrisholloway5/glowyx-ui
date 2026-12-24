"use client";

import { Button, ThemeIcon } from "glowyx-ui";

export default function ThemeIconBasic() {
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Switch between light and dark"
      // The icon needs no state of its own: it follows the class.
      onClick={() => document.documentElement.classList.toggle("dark")}
    >
      <ThemeIcon />
    </Button>
  );
}
