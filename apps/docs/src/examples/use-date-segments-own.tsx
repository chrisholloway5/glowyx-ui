"use client";

import { DateSegment, DateSegmentLiteral, dateFieldOrder, useDateSegments } from "glowyx-ui";
import { useState } from "react";

const locale = "en-GB";
const parts = dateFieldOrder(locale, "minute", { timeOnly: true });

export default function UseDateSegmentsOwn() {
  const [alarm, setAlarm] = useState<string | null>("07:30");
  const { segments, groupProps } = useDateSegments({
    parts,
    locale,
    value: alarm,
    onValueChange: setAlarm,
    step: 5,
  });
  return (
    <div className="flex flex-col items-center gap-3">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would need a legend */}
      <div
        {...groupProps}
        role="group"
        aria-label="Alarm"
        dir="ltr"
        className="flex items-center rounded-xl border bg-card px-6 py-4 font-semibold text-5xl text-card-foreground shadow-sm"
      >
        {segments.map((segment) =>
          segment.type === "literal" ? (
            <DateSegmentLiteral key="colon" className="px-1 text-muted-foreground">
              {segment.text}
            </DateSegmentLiteral>
          ) : (
            <DateSegment
              key={segment.type}
              segment={segment}
              className="rounded-lg px-2 py-1 focus-within:bg-primary focus-within:text-primary-foreground data-empty:not-focus-within:text-muted-foreground"
            />
          ),
        )}
      </div>
      <p className="text-muted-foreground text-sm">
        {alarm ? `The alarm rings at ${alarm}.` : "No alarm is set."}
      </p>
    </div>
  );
}
