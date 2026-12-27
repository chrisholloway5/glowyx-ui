"use client";

import { DateSettingsProvider, MoneyProvider } from "glowyx-ui";
import { createContext, type ReactNode, useContext } from "react";
import { de, en, type Words } from "./words";

const languages = { de, en };
export type Language = keyof typeof languages;

const WordsContext = createContext<Partial<Words>>(en);

/** The words of the page's language. */
export const useWords = () => useContext(WordsContext);

export function WordsProvider({ language, children }: { language: Language; children: ReactNode }) {
  const words: Partial<Words> = languages[language];
  return (
    <WordsContext.Provider value={words}>
      <DateSettingsProvider locale={words.locale} labels={words.dates}>
        <MoneyProvider locale={words.locale} currency="EUR">
          {children}
        </MoneyProvider>
      </DateSettingsProvider>
    </WordsContext.Provider>
  );
}
