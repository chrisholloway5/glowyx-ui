import { LanguageSwitcher } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type languageSwitcher from "../content/items/language-switcher.ts";

export default function LanguageSwitcherVariant({
  variant,
  show,
  size,
}: CombinationOf<typeof languageSwitcher>) {
  const [language, setLanguage] = useState("en");
  return (
    <div className={variant === "select" ? "w-44" : undefined}>
      <LanguageSwitcher
        variant={variant}
        show={show}
        size={size}
        languages={["en", "de", "fr"]}
        value={language}
        onValueChange={setLanguage}
      />
    </div>
  );
}
