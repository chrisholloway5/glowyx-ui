"use client";

import { LanguageSwitcher } from "glowyx-ui";
import { useState } from "react";

const languages = [
  ...["ar", "bg", "cs", "da", "de", "el", "en-GB", "en-US", "es-419", "es-ES", "et", "fi", "fr"],
  ...["he", "hi", "hu", "id", "it", "ja", "ko", "lt", "nl", "pl", "pt-BR", "pt-PT", "ro", "sv"],
  ...["th", "tr", "uk", "vi", "zh-Hans", "zh-Hant"],
];

export default function LanguageSwitcherMany() {
  const [language, setLanguage] = useState("de");
  return (
    <LanguageSwitcher
      languages={languages}
      sort
      value={language}
      onValueChange={setLanguage}
      labels={{
        trigger: "Sprache",
        search: "Suchen",
        empty: "Nichts gefunden",
        results: (count) => (count === 1 ? "1 Sprache" : `${count} Sprachen`),
      }}
    />
  );
}
