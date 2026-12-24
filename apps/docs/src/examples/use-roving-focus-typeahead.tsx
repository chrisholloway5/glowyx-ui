"use client";

import { useRovingFocus } from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

const countries = [
  "Argentina",
  "Austria",
  "Brazil",
  "Canada",
  "Chile",
  "Costa Rica",
  "Côte d’Ivoire",
  "Croatia",
  "Denmark",
  "Finland",
  "Iceland",
  "Japan",
  "Kenya",
  "New Zealand",
  "Portugal",
];

export default function UseRovingFocusTypeahead() {
  const [country, setCountry] = useState("Brazil");
  const { rootProps, itemProps } = useRovingFocus({ orientation: "vertical", typeahead: true });
  return (
    <div
      role="listbox"
      aria-label="Country"
      className="flex h-64 w-full max-w-xs flex-col gap-0.5 overflow-y-auto rounded-xl border border-border p-1.5"
      {...rootProps}
    >
      {countries.map((name) => (
        <button
          key={name}
          type="button"
          role="option"
          aria-selected={name === country}
          className="flex w-full shrink-0 cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-start text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset aria-selected:font-medium"
          onClick={() => setCountry(name)}
          {...itemProps(name, { selected: name === country })}
        >
          {name}
          {name === country && <CheckIcon aria-hidden="true" className="size-4 shrink-0" />}
        </button>
      ))}
    </div>
  );
}
