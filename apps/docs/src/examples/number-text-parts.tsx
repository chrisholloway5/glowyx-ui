"use client";

import { NumberText } from "glowyx-ui";

export default function NumberTextParts() {
  return (
    <div>
      <p className="text-muted-foreground text-sm">Used this month</p>
      <NumberText
        value={1284.5}
        unit="kWh"
        decimals={2}
        className="font-semibold text-3xl"
        parts={(parts) =>
          parts.map(({ type, value }) =>
            type === "integer" || type === "group" ? (
              value
            ) : (
              <span
                key={type}
                className="font-normal text-lg text-muted-foreground"
                suppressHydrationWarning
              >
                {value}
              </span>
            ),
          )
        }
      />
    </div>
  );
}
