"use client";

import { PickupPicker, PickupPickerList, PickupPickerSearch, type PickupPlace } from "glowyx-ui";
import { useState } from "react";

const hours = {
  timeZone: "Europe/Dublin",
  week: {
    1: [{ start: "08:00", end: "20:00" }],
    2: [{ start: "08:00", end: "20:00" }],
    3: [{ start: "08:00", end: "20:00" }],
    4: [{ start: "08:00", end: "20:00" }],
    5: [{ start: "08:00", end: "22:00" }],
    6: [{ start: "10:00", end: "18:00" }],
  },
};

const towns: Record<string, PickupPlace[]> = {
  cork: [
    { id: "c1", name: "Mill Lane", address: "4 Mill Lane, Cork", distance: 400, hours },
    { id: "c2", name: "Harbour", address: "17 Quay Street, Cork", distance: 1240, hours },
  ],
  galway: [
    { id: "g1", name: "Eyre Corner", address: "2 Eyre Street, Galway", distance: 650, hours },
    { id: "g2", name: "Salthill", address: "31 Shore Road, Galway", distance: 3100, hours },
    { id: "g3", name: "Oranmore", address: "8 Main Street, Oranmore", distance: 9400, hours },
  ],
};

/** Stands for your server. "offline" shows what happens when it can't be reached. */
async function findPlaces(town: string) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (town === "offline") throw new Error("offline");
  return towns[town] ?? [];
}

export default function PickupPickerSearchExample() {
  const [places, setPlaces] = useState<PickupPlace[]>([]);

  async function load(town: string, signal: AbortSignal) {
    const found = town ? await findPlaces(town.toLowerCase()) : [];
    if (!signal.aborted) setPlaces(found);
  }

  return (
    <PickupPicker
      className="max-w-lg"
      places={places}
      units="km"
      onSearch={load}
      onLocate={(_position, signal) => load("cork", signal)}
    >
      <PickupPickerSearch placeholder="Cork or Galway" />
      <PickupPickerList />
    </PickupPicker>
  );
}
