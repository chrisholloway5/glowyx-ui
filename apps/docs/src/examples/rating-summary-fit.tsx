import {
  RatingSummary,
  RatingSummaryAspects,
  RatingSummaryBars,
  RatingSummaryScore,
} from "glowyx-ui";

export default function RatingSummaryFit() {
  return (
    <RatingSummary
      distribution={{ 5: 41, 4: 28, 3: 9, 2: 2, 1: 1 }}
      className="w-full max-w-xs gap-6"
    >
      <RatingSummaryScore />
      <RatingSummaryBars />
      <RatingSummaryAspects
        variant="scale"
        items={[
          { label: "Fit", value: -0.4, low: "Small", middle: "True to size", high: "Large" },
          { label: "Warmth", value: 0.05, low: "Cool", middle: "As described", high: "Warm" },
        ]}
      />
      <RatingSummaryAspects
        items={[
          { label: "Quality", value: 4.7 },
          { label: "Value for money", value: 3.9 },
        ]}
      />
    </RatingSummary>
  );
}
