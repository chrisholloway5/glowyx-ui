"use client";

import { Button, Stat, StatChange, StatGroup, StatLabel, StatValue } from "glowyx-ui";
import { useEffect, useState } from "react";

const lastWeek = { bookings: 312, bookingsChange: 0.06, guests: 1040, guestsChange: 0.11 };
const thisWeek = { bookings: 287, bookingsChange: -0.08, guests: 953, guestsChange: -0.084 };

export default function StatLoading() {
  const [week, setWeek] = useState(lastWeek);
  const [loading, setLoading] = useState(false);
  const { bookings, bookingsChange, guests, guestsChange } = week;

  // Stands in for a request to your server.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setWeek((shown) => (shown === lastWeek ? thisWeek : lastWeek));
      setLoading(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-4">
      <StatGroup label="Bookings" columns={2} className="w-full">
        <Stat surface="card" loading={loading}>
          <StatLabel>Bookings</StatLabel>
          <StatValue value={bookings} />
          <StatChange value={bookingsChange} from="from the week before" />
        </Stat>
        <Stat surface="card" loading={loading}>
          <StatLabel>Guests</StatLabel>
          <StatValue value={guests} />
          <StatChange value={guestsChange} from="from the week before" />
        </Stat>
      </StatGroup>
      <Button variant="outline" loading={loading} onClick={() => setLoading(true)}>
        Show another week
      </Button>
    </div>
  );
}
