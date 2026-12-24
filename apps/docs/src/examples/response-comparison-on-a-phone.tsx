"use client";

import { ResponseComparison, ResponseComparisonItem } from "glowyx-ui";

export default function ResponseComparisonOnAPhone() {
  return (
    <ResponseComparison blind collapseAfterChoice size="sm" className="max-w-80">
      <ResponseComparisonItem value="nova-3" label="Nova 3" meta="3.1 s">
        Cut the onions fine and let them go soft in butter for twenty minutes, without colour. Only
        then add the rice, and stir until each grain shines.
      </ResponseComparisonItem>
      <ResponseComparisonItem value="atlas-mini" label="Atlas Mini" meta="0.8 s">
        Fry the rice with the onions for two minutes, add the wine, and then the hot stock, one
        ladle at a time.
      </ResponseComparisonItem>
    </ResponseComparison>
  );
}
