import { RatingSummary, RatingSummaryBars, RatingSummaryScore } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const distribution = { 5: 50, 4: 25, 3: 0, 2: 25, 1: 0 };

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 20, width: 500 }}>
    <RatingSummary layout="split" distribution={distribution} data-testid="first">
      <RatingSummaryScore />
      <RatingSummaryBars onValueChange={() => {}} />
    </RatingSummary>
    <div style={{ height: 2000 }} />
    <RatingSummary distribution={distribution} data-testid="below" />
  </main>,
);
