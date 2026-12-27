"use client";

import { NativeSelect } from "glowyx-ui";
import { MapPinIcon } from "lucide-react";
import { useId, useLayoutEffect, useRef } from "react";
import { type CountryCode, countries } from "@/content/shop";
import { countryWords } from "@/content/words";
import { useTill } from "./till";

const options = countries.map(({ code, name, currency }) => (
  <option key={code} value={code}>
    {countryWords.option(name, currency)}
  </option>
));

/**
 * Where it goes to. It decides the money, the tax, the price of the parcel and the day on which it comes. Without scripts
 * it would change nothing, so it isn't there then.
 */
export function CountryChoice() {
  const { country, setCountry } = useTill();
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 noscript:hidden">
      <label htmlFor={id}>{countryWords.label}</label>
      <NativeSelect
        id={id}
        size="sm"
        className="w-auto max-w-full"
        value={country.code}
        onValueChange={(code) => setCountry(code as CountryCode)}
      >
        {options}
      </NativeSelect>
    </div>
  );
}

/** The same for the header: an icon with the country below it. The browser's own choice lies unseen above both. */
export function CountryButton() {
  const { country, setCountry } = useTill();
  const field = useRef<HTMLSelectElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only as the page wakes up
  useLayoutEffect(() => {
    // Somebody may have chosen before that, which no event tells of. The next drawing would take it back.
    const chosen = countries.find(({ code }) => code === field.current?.value);
    if (chosen && chosen.code !== country.code) setCountry(chosen.code);
  }, []);
  return (
    <div className="relative flex min-h-11 min-w-11 flex-col items-center justify-center gap-1 rounded-md px-2 py-1.5 text-center font-medium text-xs/4 hover:bg-muted outline-transparent has-focus-visible:outline-2 has-focus-visible:ring-(length:--glowyx-ring-width,3px) has-focus-visible:ring-ring noscript:hidden">
      <MapPinIcon aria-hidden="true" className="size-5" />
      <span aria-hidden="true" className="max-lg:sr-only">
        {country.name}
      </span>
      <select
        ref={field}
        aria-label={countryWords.label}
        // Or a browser that fills in at a reload what stood here would count as somebody who chooses.
        autoComplete="off"
        // Large enough that a phone doesn't zoom in on it.
        className="absolute inset-0 size-full cursor-pointer appearance-none bg-card text-base text-foreground opacity-0"
        value={country.code}
        onChange={({ target }) => setCountry(target.value as CountryCode)}
      >
        {options}
      </select>
    </div>
  );
}
