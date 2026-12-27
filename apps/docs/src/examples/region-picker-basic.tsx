"use client";

import { formatMoney, RegionPicker, type RegionPickerValue } from "glowyx-ui";
import { useState } from "react";

const regions = [
  { country: "AT", languages: ["de", "en"], currencies: ["EUR"] },
  { country: "CH", languages: ["de", "fr", "it", "en"], currencies: ["CHF", "EUR"] },
  { country: "DE", languages: ["de", "en"], currencies: ["EUR"] },
  { country: "FR", languages: ["fr", "en"], currencies: ["EUR"] },
  { country: "GB", languages: ["en"], currencies: ["GBP", "EUR"] },
  { country: "JP", languages: ["ja", "en"], currencies: ["JPY"] },
  { country: "PT", languages: ["pt-PT", "en"], currencies: ["EUR"] },
  { country: "US", languages: ["en", "es"], currencies: ["USD"] },
];

// What sending a parcel costs you, in the currencies you take.
const sending: Record<string, number> = { CHF: 9, EUR: 8.5, GBP: 7.25, JPY: 1400, USD: 9.75 };

export default function RegionPickerBasic() {
  const [region, setRegion] = useState<RegionPickerValue>({
    country: "CH",
    language: "en",
    currency: "CHF",
  });
  const amount = sending[region.currency] ?? 0;

  return (
    <footer className="flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-border border-t pt-4 text-sm">
      <p className="m-0 text-muted-foreground" suppressHydrationWarning>
        Sending costs {formatMoney(amount, { currency: region.currency, locale: "en" })}.
      </p>
      <RegionPicker
        regions={regions}
        first={["CH", "DE", "AT"]}
        locale="en"
        value={region}
        onValueChange={async (next) => {
          // Tell your server here.
          await new Promise((done) => setTimeout(done, 500));
          setRegion(next);
        }}
      />
    </footer>
  );
}
