"use client";

import { Slider, SliderLabel, SliderValue, useElementSize } from "glowyx-ui";
import { useRef, useState } from "react";

const people = ["Ada", "Bram", "Chidi", "Dina", "Elif", "Finn", "Greta", "Hugo", "Ines"];

export default function UseElementSizeColumns() {
  const [width, setWidth] = useState(100);
  const list = useRef<HTMLUListElement>(null);
  const size = useElementSize(list);
  // As wide as a name needs. It is measured, since it grows with the size of the text.
  const ruler = useRef<HTMLDivElement>(null);
  const room = useElementSize(ruler);
  // One row, whatever fits. The last place says how many are left.
  const places = size && room ? Math.max(1, Math.floor(size.width / room.width)) : 3;
  const shown = people.length > places ? people.slice(0, places - 1) : people;
  const rest = people.length - shown.length;

  return (
    <div className="relative flex w-full max-w-md flex-col gap-6">
      <Slider value={width} onValueChange={setWidth} min={40}>
        <SliderLabel>Width of the list</SliderLabel>
        <SliderValue />
      </Slider>
      <div ref={ruler} aria-hidden="true" className="invisible absolute w-22" />
      <ul
        ref={list}
        className="grid gap-2 text-center text-sm"
        style={{ width: `${width}%`, gridTemplateColumns: `repeat(${places}, minmax(0, 1fr))` }}
      >
        {shown.map((person) => (
          <li key={person} className="truncate rounded-md bg-muted px-2 py-3">
            {person}
          </li>
        ))}
        {rest > 0 && (
          <li className="truncate rounded-md border border-border border-dashed px-2 py-3 text-muted-foreground">
            {rest} more
          </li>
        )}
      </ul>
    </div>
  );
}
