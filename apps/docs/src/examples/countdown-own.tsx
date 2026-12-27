"use client";

import { Countdown } from "glowyx-ui";

const deadline = new Date();
deadline.setDate(deadline.getDate() + 12);
deadline.setHours(17, 0, 0, 0);

export default function CountdownOwn() {
  return (
    <Countdown
      to={deadline}
      units={["day", "hour"]}
      variant="tiles"
      aria-label="Until applications close"
    >
      {({ days, hours, ended }) => (
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
          <span className="min-w-[2ch] text-center font-semibold text-5xl text-primary tabular-nums">
            {days ?? "--"}
          </span>
          <div>
            <p className="font-medium">
              {ended ? "Applications are closed" : "days left to apply"}
            </p>
            <p className="text-muted-foreground text-sm">
              and {hours ?? "--"} hours, until five in the afternoon
            </p>
          </div>
        </div>
      )}
    </Countdown>
  );
}
