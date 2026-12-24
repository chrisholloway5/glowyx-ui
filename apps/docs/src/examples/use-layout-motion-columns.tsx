"use client";

import { Button, useAnnounce, useLayoutMotion } from "glowyx-ui";
import { useRef, useState } from "react";

const all = ["Tent", "Stove", "Map", "Torch", "Rope"];

export default function UseLayoutMotionColumns() {
  const [packed, setPacked] = useState(["Map"]);
  const lists = useRef<HTMLDivElement>(null);
  const measure = useLayoutMotion(lists);
  const { announce, region } = useAnnounce();

  function move(thing: string) {
    const away = packed.includes(thing);
    measure();
    setPacked(away ? packed.filter((one) => one !== thing) : [...packed, thing]);
    announce(`${thing} ${away ? "taken out of" : "put into"} the backpack`);
    // It is another button there, and whoever used the keyboard goes along with it.
    requestAnimationFrame(() =>
      lists.current?.querySelector<HTMLElement>(`[data-motion-key="${thing}"] button`)?.focus(),
    );
  }

  const column = (title: string, things: string[]) => (
    <section className="min-w-0 rounded-lg bg-muted p-3">
      <h3 className="mb-2 font-medium text-sm">{title}</h3>
      <ul className="flex min-h-56 flex-col gap-2">
        {things.map((thing) => (
          <li key={thing} data-motion-key={thing}>
            <Button variant="outline" className="w-full" onClick={() => move(thing)}>
              {thing}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="relative w-full max-w-md">
      <div ref={lists} className="grid grid-cols-2 gap-3">
        {column(
          "On the floor",
          all.filter((thing) => !packed.includes(thing)),
        )}
        {column("In the backpack", packed)}
      </div>
      {region}
    </div>
  );
}
