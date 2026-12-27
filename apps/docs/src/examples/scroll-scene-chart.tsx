"use client";

import { ScrollBox, ScrollScene, ScrollSceneStage, Sparkline } from "glowyx-ui";
import { useState } from "react";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const visitors = [410, 380, 520, 760, 1240, 1890, 2640, 2710, 1730, 960, 540, 620];
const last = months.length - 1;

export default function ScrollSceneChart() {
  // It changes twelve times on the way, so a state is fine. The line itself needs none.
  const [month, setMonth] = useState(last);

  return (
    <ScrollBox
      axis="y"
      label="Visitors of the island, month by month"
      className="h-96 w-full max-w-lg rounded-lg border border-border bg-card text-card-foreground [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 py-10 text-muted-foreground">Scroll down in this box.</p>
      <ScrollScene
        length={3}
        aria-label="A year on the island"
        onProgress={(progress) => setMonth(Math.round(progress * last))}
      >
        <ScrollSceneStage className="gap-6 px-6">
          <p>
            <span className="block text-muted-foreground">Visitors in {months[month]}</span>
            <span
              className="font-semibold text-5xl tabular-nums tracking-tight"
              suppressHydrationWarning
            >
              {visitors[month]?.toLocaleString("en-US")}
            </span>
          </p>
          <div className="border-border border-b">
            {/* A sparkline runs from left to right in every language, and so does this. */}
            <Sparkline
              data={visitors}
              area
              label="Visitors in a year: 410 in January, 2,710 at the most in August, 620 in December"
              className="h-32 w-full [clip-path:inset(0_calc((1-var(--scene))*100%)_0_0)]"
            />
          </div>
        </ScrollSceneStage>
      </ScrollScene>
      <p className="px-6 py-16 text-muted-foreground">Come in May, before everybody else does.</p>
    </ScrollBox>
  );
}
