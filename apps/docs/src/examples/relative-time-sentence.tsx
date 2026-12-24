"use client";

import { formatRelativeTime, SegmentedControl, SegmentedControlItem, useNow } from "glowyx-ui";
import { useState } from "react";

// The text comes from Intl, and the sentence around it from your own translations.
const languages = {
  en: { name: "English", edited: (when: string) => `Mara edited this page ${when}.` },
  de: { name: "Deutsch", edited: (when: string) => `Mara hat diese Seite ${when} bearbeitet.` },
  ja: { name: "日本語", edited: (when: string) => `Maraさんが${when}にこのページを編集しました。` },
};

export default function RelativeTimeSentence() {
  const [language, setLanguage] = useState<keyof typeof languages>("en");
  const now = useNow();
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <SegmentedControl
        aria-label="Language"
        size="sm"
        value={language}
        onValueChange={(next: keyof typeof languages) => setLanguage(next)}
      >
        {Object.entries(languages).map(([id, { name }]) => (
          <SegmentedControlItem key={id} value={id} lang={id}>
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <p lang={language} className="min-h-10 text-sm">
        {now !== null &&
          languages[language].edited(
            formatRelativeTime(now - 26 * 3_600_000, { now, locale: language }),
          )}
      </p>
    </div>
  );
}
