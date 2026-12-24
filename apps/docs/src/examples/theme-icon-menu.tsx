"use client";

import {
  Button,
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  ThemeIcon,
} from "glowyx-ui";
import { useState } from "react";

type Theme = "light" | "dark" | "system";

const themes: { value: Theme; word: string }[] = [
  { value: "light", word: "Light" },
  { value: "dark", word: "Dark" },
  { value: "system", word: "As my device" },
];

export default function ThemeIconMenu() {
  const [theme, setTheme] = useState<Theme>("system");
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" size="icon" aria-label="Theme" />}>
        <ThemeIcon theme={theme} />
      </MenuTrigger>
      <MenuContent>
        <MenuRadioGroup value={theme} onValueChange={(value: Theme) => setTheme(value)}>
          {themes.map(({ value, word }) => (
            <MenuRadioItem key={value} value={value}>
              {word}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}
