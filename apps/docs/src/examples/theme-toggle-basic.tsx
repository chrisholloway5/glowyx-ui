"use client";

import { ThemeScope, ThemeToggle } from "glowyx-ui";
import { useState } from "react";

export default function ThemeToggleBasic() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  return (
    // A piece of a page. In an app, ThemeProvider keeps the theme and changes the page itself.
    <ThemeScope mode={theme} className="w-full max-w-md rounded-lg border border-border">
      <header className="flex items-center justify-between gap-4 border-border border-b py-2 ps-4 pe-2">
        <span className="font-semibold">Field Notes</span>
        <ThemeToggle value={theme} onValueChange={setTheme} />
      </header>
      <p className="p-4 text-muted-foreground text-sm">Press the icon, and this page changes.</p>
    </ThemeScope>
  );
}
