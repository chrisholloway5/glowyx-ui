"use client";

import {
  RegionPicker,
  RegionPickerContent,
  RegionPickerNotice,
  RegionPickerTrigger,
  type RegionPickerValue,
} from "glowyx-ui";
import { useState } from "react";

const regions = [
  { country: "GB", languages: ["en"], currencies: ["GBP"] },
  { country: "PT", languages: ["pt-PT", "en"], currencies: ["EUR"] },
];

export default function RegionPickerNoticeExample() {
  const [region, setRegion] = useState<RegionPickerValue>({
    country: "GB",
    language: "en",
    currency: "GBP",
  });

  return (
    <div className="grid w-full max-w-2xl gap-6">
      <RegionPickerNotice
        suggested={{ country: "PT", language: "en", currency: "EUR" }}
        locale="en"
        onAccept={setRegion}
      />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <strong>Little Fern</strong>
        <RegionPicker regions={regions} locale="en" value={region} onValueChange={setRegion}>
          <RegionPickerTrigger show="code" />
          <RegionPickerContent />
        </RegionPicker>
      </header>
    </div>
  );
}
