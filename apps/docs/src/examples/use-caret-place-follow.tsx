"use client";

import { Textarea, useCaretPlace } from "glowyx-ui";
import { useRef, useState } from "react";

const LIMIT = 120;

export default function UseCaretPlaceFollow() {
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const { getRect } = useCaretPlace(field);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const [left, setLeft] = useState(LIMIT);

  const follow = () => {
    const caret = getRect();
    const around = box.current?.getBoundingClientRect();
    if (caret && around) {
      setPlace({ left: caret.left - around.left, top: caret.bottom - around.top + 4 });
    }
    setLeft(LIMIT - (field.current?.value.length ?? 0));
  };

  return (
    <div ref={box} className="relative w-full max-w-sm">
      <Textarea
        ref={field}
        rows={4}
        maxLength={LIMIT}
        aria-label="Message for the parcel"
        placeholder="A few words for the parcel"
        onSelect={follow}
        onInput={follow}
        onFocus={follow}
        onScroll={follow}
        onBlur={() => setPlace(null)}
      />
      {place && (
        <span
          aria-hidden
          style={place}
          className="pointer-events-none absolute rounded-full bg-foreground px-2 py-0.5 text-background text-xs tabular-nums"
        >
          {left}
        </span>
      )}
    </div>
  );
}
