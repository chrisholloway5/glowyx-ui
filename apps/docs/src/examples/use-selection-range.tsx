"use client";

import { useSelection } from "glowyx-ui";

const photos = [
  { id: "harbour", title: "Harbour at dawn" },
  { id: "market", title: "The market street" },
  { id: "tram", title: "Tram number 28" },
  { id: "bridge", title: "The old bridge" },
  { id: "ferry", title: "Ferry to the island" },
  { id: "lights", title: "Lights on the pier" },
];

export default function UseSelectionRange() {
  const selection = useSelection({ ids: photos.map((photo) => photo.id) });
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="text-muted-foreground text-sm">
        Hold Shift and press a photo to choose the stretch between the last one and this one.
      </p>
      <ul className="grid grid-cols-3 gap-2">
        {photos.map((photo) => (
          <li key={photo.id}>
            <button
              type="button"
              aria-pressed={selection.has(photo.id)}
              onClick={(event) => selection.toggle(photo.id, { range: event.shiftKey })}
              className={`flex aspect-square w-full items-end rounded-md border p-2 text-left text-xs ${
                selection.has(photo.id)
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border bg-card text-card-foreground"
              }`}
            >
              {photo.title}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="text-sm">
        {selection.count === 0 ? "No photo chosen" : `${selection.count} chosen`}
      </p>
    </div>
  );
}
