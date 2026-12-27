"use client";

import {
  Field,
  FieldLabel,
  SegmentedControl,
  SegmentedControlItem,
  SizeGuide,
  SizeGuideFinder,
  type SizeGuideFit,
  SizeGuideTable,
  SizeGuideUnits,
} from "glowyx-ui";
import { useState } from "react";

const measures = [
  { id: "chest", label: "Chest", help: "Around the fullest part, arms down." },
  { id: "waist", label: "Waist", help: "Where you would tie a belt." },
];

const jackets = [
  { id: "s", labels: { Size: "S" }, measures: { chest: [88, 95], waist: [76, 83] } },
  { id: "m", labels: { Size: "M" }, measures: { chest: [96, 103], waist: [84, 91] } },
  { id: "l", labels: { Size: "L" }, measures: { chest: [104, 111], waist: [92, 99] } },
  { id: "xl", labels: { Size: "XL" }, measures: { chest: [112, 119], waist: [100, 107] } },
] as const;

/** Where the tape goes. Decoration: the fields say it in words. */
const body = (
  <svg viewBox="0 0 120 130" fill="none" stroke="currentColor" aria-hidden="true">
    <path
      d="M48 6c0 12-6 15-18 18-10 3-16 10-18 24l-4 34M72 6c0 12 6 15 18 18 10 3 16 10 18 24l4 34M32 48c2 16 6 24 4 40l-4 36M88 48c-2 16-6 24-4 40l4 36"
      strokeWidth="2"
      strokeLinecap="round"
      className="text-muted-foreground"
    />
    <path d="M33 52h54M37 84h46" strokeWidth="2" strokeDasharray="4 4" className="text-primary" />
  </svg>
);

export default function SizeGuideFinderExample() {
  const [size, setSize] = useState<string | null>(null);
  const [fit, setFit] = useState<SizeGuideFit>("regular");
  return (
    <SizeGuide
      sizes={jackets}
      measures={measures}
      value={size}
      onValueChange={setSize}
      available={["s", "m", "l"]}
      className="max-w-xl"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field className="w-fit">
          <FieldLabel>How it should fit</FieldLabel>
          <SegmentedControl<SizeGuideFit> size="sm" value={fit} onValueChange={setFit}>
            <SegmentedControlItem value="close">Close</SegmentedControlItem>
            <SegmentedControlItem value="regular">Regular</SegmentedControlItem>
            <SegmentedControlItem value="loose">Loose</SegmentedControlItem>
          </SegmentedControl>
        </Field>
        <SizeGuideUnits />
      </div>
      <SizeGuideFinder fit={fit} picture={body} />
      <SizeGuideTable />
    </SizeGuide>
  );
}
