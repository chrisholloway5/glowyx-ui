"use client";

import {
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Field,
  FieldLabel,
  PagerRange,
  Price,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { useState } from "react";
import { NumberField, Pager } from "../snippets/with-words";
import { type Language, WordsProvider } from "../snippets/words-provider";

/** The app's own texts. The rest comes from the components and from the browser. */
const own = {
  en: { date: "Arrival", guests: "Guests", price: "Price for all" },
  de: { date: "Ankunft", guests: "Gäste", price: "Preis für alle" },
} satisfies Record<Language, object>;

const names: Record<Language, string> = { en: "English", de: "Deutsch" };

/** A small page in two languages, made of the files that the guide shows. */
export function WordsPanel() {
  const [language, setLanguage] = useState<Language>("de");
  const texts = own[language];
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <WordsProvider language={language}>
        <div lang={language} className="flex flex-col gap-6 bg-card p-4 sm:p-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <Field>
              <FieldLabel>{texts.date}</FieldLabel>
              <DatePicker defaultValue="2026-12-24">
                <DatePickerField />
                <DatePickerContent />
              </DatePicker>
            </Field>
            <Field>
              <FieldLabel>{texts.guests}</FieldLabel>
              <NumberField defaultValue={2} min={1} max={40} />
            </Field>
          </div>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span>{texts.price}</span>
            <Price value={1249.5} />
          </p>
          <Pager total={312} pageSize={20} defaultPage={2} variant="compact">
            <PagerRange />
          </Pager>
        </div>
      </WordsProvider>
      <div data-needs-script="" className="border-border border-t bg-muted/50 p-4 sm:px-6">
        <ToggleGroup
          aria-label="Language of the example"
          value={[language]}
          onValueChange={([next]) => next && setLanguage(next as Language)}
        >
          {(Object.keys(names) as Language[]).map((each) => (
            <Toggle key={each} value={each} lang={each}>
              {names[each]}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
    </div>
  );
}
