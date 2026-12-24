"use client";

import { ErrorBoundary, SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { useState } from "react";

const pages: Record<string, string[] | undefined> = {
  Lisbon: ["Tram 28", "Alfama", "Belém"],
  Oslo: ["Opera House", "Vigeland Park"],
  // Nobody has written this one yet, and the page below doesn't expect that.
  Kyoto: undefined,
};

function Sights({ city }: { city: string }) {
  const sights = pages[city] as string[];
  return (
    <ul className="m-0 list-disc ps-5 text-sm leading-7">
      {sights.map((sight) => (
        <li key={sight}>{sight}</li>
      ))}
    </ul>
  );
}

export default function ErrorBoundaryResetKeys() {
  const [city, setCity] = useState("Lisbon");

  return (
    <div className="flex min-h-48 w-full max-w-md flex-col items-start gap-4">
      <SegmentedControl aria-label="City" value={city} onValueChange={setCity}>
        {Object.keys(pages).map((name) => (
          <SegmentedControlItem key={name} value={name}>
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <ErrorBoundary resetKeys={[city]}>
        <Sights city={city} />
      </ErrorBoundary>
    </div>
  );
}
