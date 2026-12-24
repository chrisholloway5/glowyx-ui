"use client";

import { PickupPicker, type PickupPlace } from "glowyx-ui";

const shop = { start: "09:00", end: "18:00" };
const weekdays = { 1: [shop], 2: [shop], 3: [shop], 4: [shop], 5: [shop] };

const places: PickupPlace[] = [
  {
    id: "mill-lane",
    name: "Mill Lane",
    address: "4 Mill Lane, Cork",
    distance: 850,
    hours: { timeZone: "Europe/Dublin", week: { ...weekdays, 6: [shop] } },
    stock: "in-stock",
    note: "Ready in two hours",
  },
  {
    id: "harbour",
    name: "Harbour",
    address: "17 Quay Street, Cork",
    distance: 1240,
    hours: { timeZone: "Europe/Dublin", week: weekdays },
    stock: "low",
    note: "Ready in two hours",
  },
  {
    id: "station",
    name: "Station Arcade",
    address: "Station Arcade 3, Cork",
    distance: 2100,
    hours: { timeZone: "Europe/Dublin", week: { ...weekdays, 6: [shop], 0: [shop] } },
    stock: "out-of-stock",
  },
];

export default function PickupPickerBasic() {
  return (
    <PickupPicker
      className="max-w-lg"
      places={places}
      defaultValue="mill-lane"
      units="km"
      name="pickup"
    />
  );
}
