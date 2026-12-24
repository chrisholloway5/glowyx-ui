"use client";

import { Button, useScrollRestore } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const towns = ["Lisbon", "Ghent", "Turin", "Bergen", "Porto", "Krakow", "Malmo", "Graz"];
const trips = Array.from({ length: 24 }, (_, i) => ({
  id: 24 - i,
  name: `${towns[i % towns.length]} to ${towns[(i * 3 + 1) % towns.length]}`,
}));

const box = "h-80 rounded-lg border border-border bg-card text-card-foreground";

function Trips({ last, onOpen }: { last: number | null; onOpen: (id: number) => void }) {
  const list = useRef<HTMLUListElement>(null);
  useScrollRestore(list, { id: "trips" });

  // The hook brings back the place, and this the focus. preventScroll keeps the two apart.
  useEffect(() => {
    if (last !== null) document.getElementById(`trip-${last}`)?.focus({ preventScroll: true });
  }, [last]);

  return (
    <ul ref={list} aria-label="Trips" className={`${box} divide-y divide-border overflow-y-auto`}>
      {trips.map(({ id, name }) => (
        <li key={id}>
          <button
            type="button"
            id={`trip-${id}`}
            className="flex w-full justify-between gap-4 px-4 py-3 text-start text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
            onClick={() => onOpen(id)}
          >
            {name}
            <span className="text-muted-foreground tabular-nums">No. {id}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function UseScrollRestoreBasic() {
  const [open, setOpen] = useState<number | null>(null);
  const [last, setLast] = useState<number | null>(null);
  const trip = trips.find(({ id }) => id === open);
  return (
    <div className="w-full max-w-sm">
      {trip ? (
        <div className={`${box} flex flex-col items-start gap-4 p-4`}>
          <Button size="sm" variant="outline" autoFocus onClick={() => setOpen(null)}>
            Back to all trips
          </Button>
          <p className="font-semibold">{trip.name}</p>
          <p className="text-muted-foreground text-sm">Two people, one night, paid by card.</p>
        </div>
      ) : (
        <Trips
          last={last}
          onOpen={(id) => {
            setOpen(id);
            setLast(id);
          }}
        />
      )}
    </div>
  );
}
