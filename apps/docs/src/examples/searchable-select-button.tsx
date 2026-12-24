"use client";

import {
  Button,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  ComboboxValue,
} from "glowyx-ui";
import { MapPinIcon } from "lucide-react";

const cities = [
  "Amsterdam",
  "Barcelona",
  "Berlin",
  "Copenhagen",
  "Dublin",
  "Lisbon",
  "Milan",
  "Paris",
  "Prague",
  "Stockholm",
  "Vienna",
  "Warsaw",
];

export default function SearchableSelectButton() {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm">
        Newest first
      </Button>
      <Combobox items={cities}>
        <ComboboxTrigger
          aria-label="City"
          placeholder="Any city"
          render={<Button variant="outline" size="sm" />}
        >
          <MapPinIcon aria-hidden="true" />
          <ComboboxValue />
        </ComboboxTrigger>
        <ComboboxContent align="start">
          <ComboboxSearch placeholder="Find a city" />
          <ComboboxEmpty>No city found.</ComboboxEmpty>
          <ComboboxList>
            {(city: string) => (
              <ComboboxItem key={city} value={city}>
                {city}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
