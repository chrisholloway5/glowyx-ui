"use client";

import { LanguageSwitcher } from "glowyx-ui";
import { useState } from "react";

const languages = ["en", "de", "es", "fr", "pt-BR", "ar", "hi", "ja"];

export default function LanguageSwitcherMenu() {
  // Stands for the language in the address of the page.
  const [language, setLanguage] = useState("en");
  return (
    <div className="flex w-full max-w-lg flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-2">
      <span className="font-medium">Harbour Museum</span>
      <LanguageSwitcher
        languages={languages}
        value={language}
        hrefFor={(code) => `/${code}/tickets/`}
        onValueChange={setLanguage}
      />
    </div>
  );
}
