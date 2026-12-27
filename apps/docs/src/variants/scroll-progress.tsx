import { ScrollProgress } from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type scrollProgress from "../content/items/scroll-progress.ts";

/** Halfway down, where there is something to see. */
function toTheMiddle(area: HTMLElement | null) {
  if (area) area.scrollTop = 60;
}

export default function ScrollProgressVariant({
  variant,
  size,
  tone,
  edge,
}: CombinationOf<typeof scrollProgress>) {
  const area = useRef<HTMLElement | null>(null);
  const progress = (
    <ScrollProgress
      target={area}
      variant={variant}
      sections={["start", "middle", "end"].map((part) => `${part}-${size}-${tone}-${edge}`)}
      size={size}
      tone={tone}
      edge={edge}
    />
  );
  return (
    <section
      ref={(element) => {
        area.current = element;
        toTheMiddle(element);
      }}
      aria-label="Something long"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
      className="h-24 w-52 max-w-full overflow-y-auto rounded-lg border border-border focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {edge === "top" && progress}
      {edge === "inline" && <div className="sticky top-10 px-4 text-center">{progress}</div>}
      {["start", "middle", "end"].map((part) => (
        <div key={part} id={`${part}-${size}-${tone}-${edge}`} className="h-18" />
      ))}
      {edge === "bottom" && progress}
    </section>
  );
}
