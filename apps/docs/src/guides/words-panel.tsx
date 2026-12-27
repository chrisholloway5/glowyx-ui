"use client";

import type { PlainDate } from "glowyx-ui";
import {
  Field,
  FieldLabel,
  formatDate,
  Price,
  Toggle,
  ToggleGroup,
  useDateSettings,
} from "glowyx-ui";
import { useState } from "react";
import { LoadMore, NumberField } from "../snippets/with-words";
import { type Language, WordsProvider } from "../snippets/words-provider";

/** The app's own texts. The rest comes from the components and from the browser. */
const own = {
  en: { date: "Arrival", guests: "Guests", price: "Price for all" },
  de: { date: "Ankunft", guests: "Gäste", price: "Preis für alle" },
} satisfies Record<Language, object>;

const names: Record<Language, string> = { en: "English", de: "Deutsch" };

/** How many rooms there are to load, in steps of twenty. */
const ROOMS = 52;

/** A day in the language that the provider says. */
function Day({ date }: { date: PlainDate }) {
  const { locale } = useDateSettings();
  return (
    <time dateTime={date} className="font-medium" suppressHydrationWarning>
      {formatDate(date, { locale, dateStyle: "full" })}
    </time>
  );
}

/** A small page in two languages, made of the files that the guide shows. */
export function WordsPanel() {
  const [language, setLanguage] = useState<Language>("de");
  const [loaded, setLoaded] = useState(20);
  const texts = own[language];
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <WordsProvider language={language}>
        <div lang={language} className="flex flex-col gap-6 bg-card p-4 sm:p-6">
          <Field className="max-w-64">
            <FieldLabel>{texts.guests}</FieldLabel>
            <NumberField defaultValue={2} min={1} max={40} />
          </Field>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span>{texts.date}</span>
            <Day date="2026-12-24" />
          </p>
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span>{texts.price}</span>
            <Price value={1249.5} />
          </p>
          <LoadMore
            variant="progress"
            loaded={loaded}
            total={ROOMS}
            hasMore={loaded < ROOMS}
            onLoadMore={async () => {
              await new Promise((done) => setTimeout(done, 700));
              setLoaded((loaded) => Math.min(ROOMS, loaded + 20));
            }}
          />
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
