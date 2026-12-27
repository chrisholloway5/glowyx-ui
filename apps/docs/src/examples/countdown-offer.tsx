"use client";

import { Countdown } from "glowyx-ui";

const sunday = new Date();
sunday.setDate(sunday.getDate() + 7 - sunday.getDay());
sunday.setHours(23, 59, 59, 0);

export default function CountdownOffer() {
  return (
    <p className="w-full rounded-lg bg-muted px-4 py-3 text-center text-sm">
      Free delivery ends in{" "}
      <Countdown
        to={sunday}
        size="sm"
        showLeadingZeros={false}
        aria-label="Free delivery"
        labels={{ left: (time) => time }}
      />
    </p>
  );
}
