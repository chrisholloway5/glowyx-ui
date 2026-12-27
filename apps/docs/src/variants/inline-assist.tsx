import { InlineAssist } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/inline-assist.ts";

export default function InlineAssistVariant({ size, state }: CombinationOf<typeof item>) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const corner = useRef<HTMLSpanElement>(null);

  // Only what was asked can be under way, arrive or fail.
  useEffect(() => {
    if (!box || state === "asking") return;
    const timer = setTimeout(() => box.querySelector<HTMLElement>("[role=option]")?.click(), 50);
    return () => clearTimeout(timer);
  }, [box, state]);

  return (
    <div
      ref={setBox}
      data-size={size}
      data-state={state}
      className="relative h-64 w-104 max-w-full"
    >
      <span ref={corner} className="absolute start-0 top-0" />
      {box && (
        <InlineAssist
          open
          value="The shop is closed on Friday, because of the holiday."
          container={box}
          anchor={corner}
          size={size}
          commands={[
            { value: "shorter", label: "Shorter" },
            { value: "spelling", label: "Fix spelling" },
          ]}
          onRequest={() => {
            if (state === "ready") return "Closed on Friday.";
            if (state === "error") return "";
            return new Promise<string>(() => {});
          }}
        />
      )}
    </div>
  );
}
