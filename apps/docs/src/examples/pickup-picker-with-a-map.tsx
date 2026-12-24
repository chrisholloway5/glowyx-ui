"use client";

import { cn } from "cn";
import { PickupPicker, PickupPickerList, PickupPickerMap, type PickupPlace } from "glowyx-ui";
import { MapPinIcon } from "lucide-react";

const places: PickupPlace[] = [
  {
    id: "mill-lane",
    name: "Mill Lane",
    address: "4 Mill Lane, Cork",
    distance: 400,
    stock: "in-stock",
    position: { latitude: 51.899, longitude: -8.476 },
  },
  {
    id: "harbour",
    name: "Harbour",
    address: "17 Quay Street, Cork",
    distance: 1240,
    stock: "low",
    position: { latitude: 51.896, longitude: -8.462 },
  },
  {
    id: "park",
    name: "Park Gate",
    address: "9 Park Road, Cork",
    distance: 1900,
    stock: "in-stock",
    position: { latitude: 51.903, longitude: -8.466 },
  },
];

/** Where it is on the drawing below. A map library does this for you. */
const left = (longitude: number) => `${((longitude + 8.483) / 0.028) * 100}%`;
const top = (latitude: number) => `${((51.906 - latitude) / 0.013) * 100}%`;

export default function PickupPickerWithAMap() {
  return (
    <PickupPicker
      className="max-w-4xl [--glowyx-pickup-picker-height:22rem]"
      places={places}
      defaultValue="harbour"
      units="km"
    >
      <PickupPickerList />
      <PickupPickerMap>
        {({ places, value, onValueChange }) => (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full fill-none stroke-background"
            >
              <path d="M0 78 40 70 100 84" className="stroke-info/30" strokeWidth="9" />
              <path d="M0 40 100 30M28 0 40 100M66 0 72 100M0 58 100 60" strokeWidth="2" />
            </svg>
            {places.map(
              ({ id, name, position }) =>
                position && (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={id === value}
                    onClick={() => onValueChange(id)}
                    style={{ left: left(position.longitude), top: top(position.latitude) }}
                    className={cn(
                      "absolute flex min-h-8 -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border px-2.5 text-xs font-medium shadow-sm",
                      id === value
                        ? "z-1 border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground",
                    )}
                  >
                    <MapPinIcon aria-hidden="true" className="size-3.5" />
                    {name}
                  </button>
                ),
            )}
          </>
        )}
      </PickupPickerMap>
    </PickupPicker>
  );
}
