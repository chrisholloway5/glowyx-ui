"use client";

import { ModelMark, ResponseComparison, ResponseComparisonItem } from "glowyx-ui";

export default function ResponseComparisonTwo() {
  return (
    <ResponseComparison className="max-w-3xl">
      <ResponseComparisonItem
        value="nova-3"
        label="Nova 3"
        mark={<ModelMark name="Nova 3" size="sm" />}
      >
        Water the tomatoes in the morning, about ten litres for each square metre, two or three
        times a week. A deep watering every few days is better than a little each day, because the
        roots follow the water down. Keep the leaves dry, or they catch blight.
      </ResponseComparisonItem>
      <ResponseComparisonItem
        value="atlas-mini"
        label="Atlas Mini"
        mark={<ModelMark name="Atlas Mini" size="sm" />}
      >
        Every day in summer, and every other day when it is cooler. Put a finger into the soil: when
        the first three centimetres are dry, it is time.
      </ResponseComparisonItem>
    </ResponseComparison>
  );
}
