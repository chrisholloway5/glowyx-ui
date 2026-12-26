"use client";

import { SwipeAction, SwipeActions, SwipeActionsGroup, toastUndo } from "glowyx-ui";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";

const all = ["Lisbon to Faro", "Faro to Seville", "Seville to Cádiz"];

export default function SwipeActionsWithUndo() {
  const [trips, setTrips] = useState(all);
  const remove = (trip: string) => {
    setTrips((trips) => trips.filter((one) => one !== trip));
    toastUndo({
      title: `${trip} removed`,
      // Back to where it was.
      onUndo: () => setTrips((trips) => all.filter((one) => one === trip || trips.includes(one))),
      onCommit: () => {
        // Now tell your server.
      },
    });
  };
  return (
    <SwipeActionsGroup>
      <ul className="w-full max-w-md divide-y divide-border overflow-hidden rounded-xl border border-border">
        {trips.map((trip) => (
          <SwipeActions
            key={trip}
            render={<li />}
            label={trip}
            end={
              <SwipeAction
                full
                removes
                tone="error"
                icon={<Trash2Icon />}
                label="Remove"
                onAction={() => remove(trip)}
              />
            }
          >
            <p className="px-4 py-3">{trip}</p>
          </SwipeActions>
        ))}
        {trips.length === 0 && <li className="p-4 text-muted-foreground">No trips left</li>}
      </ul>
    </SwipeActionsGroup>
  );
}
