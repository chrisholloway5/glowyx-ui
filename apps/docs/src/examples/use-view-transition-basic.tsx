"use client";

import { useViewTransition } from "glowyx-ui";
import { useRef, useState } from "react";

const pictures = [
  { id: "harbour", name: "Harbour at dawn", look: "from-chart-1 to-chart-2" },
  { id: "bridge", name: "The bridge at noon", look: "from-chart-3 to-chart-4" },
  { id: "lanterns", name: "Lanterns at night", look: "from-chart-5 to-chart-1" },
];

export default function UseViewTransitionBasic() {
  const { transition } = useViewTransition();
  const [shown, setShown] = useState<string | null>(null);
  // Where each picture is now: in its button, or large.
  const places = useRef<Record<string, HTMLElement | null>>({});

  const show = (id: string | null) =>
    transition(() => setShown(id), {
      names: Object.fromEntries(pictures.map((one) => [one.id, () => places.current[one.id]])),
    });

  const picture = ({ id, look }: (typeof pictures)[number]) => (
    <span
      key={id}
      ref={(element) => {
        places.current[id] = element;
      }}
      className={`block size-full rounded-md bg-linear-to-br forced-color-adjust-none ${look}`}
    />
  );
  const large = pictures.find((one) => one.id === shown);

  return (
    <div className="flex w-72 max-w-full flex-col gap-3">
      <div className="grid aspect-video place-items-center rounded-md border border-border border-dashed">
        {large ? (
          picture(large)
        ) : (
          <p className="text-muted-foreground text-sm">Choose a picture.</p>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {pictures.map((one) => (
          <button
            key={one.id}
            type="button"
            aria-label={one.name}
            aria-pressed={one.id === shown}
            onClick={() => show(one.id === shown ? null : one.id)}
            className="aspect-video rounded-md bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {one.id === shown ? null : picture(one)}
          </button>
        ))}
      </div>
    </div>
  );
}
