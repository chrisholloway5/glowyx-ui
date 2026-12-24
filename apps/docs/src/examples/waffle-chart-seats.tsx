"use client";

import { WaffleChart } from "glowyx-ui";
import { useState } from "react";

const guests = [
  { group: "Adults", seats: 14, price: "$24 each" },
  { group: "Children", seats: 9, price: "$12 each" },
  { group: "Reserved", seats: 5, price: "Held until Friday" },
];

export default function WaffleChartSeats() {
  const [group, setGroup] = useState<string | null>("Children");
  const picked = guests.find((row) => row.group === group);

  return (
    <div className="mx-auto w-full max-w-sm space-y-4">
      <WaffleChart
        data={guests}
        index="group"
        series={{ key: "seats", label: "Seats" }}
        total={40}
        cells={40}
        columns={8}
        mark="circle"
        value={group}
        onValueChange={setGroup}
        label="Seats sold on the evening boat"
        unitLabel="Each circle is a seat"
        locale="en-US"
      />
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {picked ? `${picked.group}: ${picked.price}` : "Pick a group to see its price."}
      </p>
    </div>
  );
}
