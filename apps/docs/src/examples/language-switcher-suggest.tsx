"use client";

import { Button, LanguageSwitcher, useDismissed } from "glowyx-ui";
import { useState } from "react";

const languages = [
  { code: "da", suggestion: "Denne side findes også på dansk" },
  { code: "de", suggestion: "Diese Seite gibt es auch auf Deutsch" },
  { code: "en", suggestion: "This page is also there in English" },
  { code: "es", suggestion: "Esta página también está en español" },
  { code: "fr", suggestion: "Cette page existe aussi en français" },
];

export default function LanguageSwitcherSuggest() {
  const [language, setLanguage] = useState("da");
  const { dismissed, restore } = useDismissed("example-language");
  return (
    <div className="grid w-full max-w-lg justify-items-start gap-14 rounded-lg border border-border px-4 py-3">
      <LanguageSwitcher
        languages={languages}
        value={language}
        onValueChange={setLanguage}
        suggest
        saveAs="example-language"
        labels={{ trigger: "Sprog", dismiss: "Luk" }}
      />
      {/* Only for this example, to see the line again. */}
      <Button
        variant="outline"
        size="sm"
        disabled={!dismissed}
        onClick={() => {
          setLanguage("da");
          restore();
        }}
      >
        Offer it again
      </Button>
    </div>
  );
}
