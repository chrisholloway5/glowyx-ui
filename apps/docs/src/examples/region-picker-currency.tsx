"use client";

import { Price, RegionPicker, RegionPickerContent, RegionPickerTrigger } from "glowyx-ui";
import { useState } from "react";

const regions = [
  { country: "GB", languages: ["en"], currencies: ["GBP", "EUR", "USD", "JPY", "SEK"] },
];
const prices: Record<string, number> = { GBP: 48, EUR: 56, USD: 62, JPY: 9400, SEK: 640 };

export default function RegionPickerCurrency() {
  const [region, setRegion] = useState({ country: "GB", language: "en", currency: "GBP" });

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Price value={prices[region.currency] ?? 0} currency={region.currency} locale="en-GB" />
      <RegionPicker
        fields={["currency"]}
        size="sm"
        regions={regions}
        locale="en-GB"
        value={region}
        onValueChange={setRegion}
      >
        <RegionPickerTrigger show="code" variant="outline" />
        <RegionPickerContent />
      </RegionPicker>
    </div>
  );
}
