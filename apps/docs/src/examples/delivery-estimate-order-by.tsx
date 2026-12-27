"use client";

import { DeliveryEstimate } from "glowyx-ui";
import { useState } from "react";

/** Stand in for your server, which knows when the last van leaves. */
const now = "2027-01-04T10:47:30Z";
const today = { arrives: "2027-01-05", orderBy: "2027-01-04T14:00:00Z" };
const tomorrow = { arrives: "2027-01-06", orderBy: "2027-01-05T14:00:00Z" };

export default function DeliveryEstimateOrderBy() {
  const [dates, setDates] = useState(today);
  return (
    <DeliveryEstimate
      {...dates}
      now={now}
      onExpire={() => setDates(tomorrow)}
      locale="en-IE"
      timeZone="Europe/Dublin"
    />
  );
}
