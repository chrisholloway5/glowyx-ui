import { BackToTop } from "glowyx-ui";
import { useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type backToTop from "../content/items/back-to-top.ts";

/** Halfway down, where the button shows. */
function toTheMiddle(area: HTMLElement | null) {
  if (area) area.scrollTop = 40;
}

export default function BackToTopVariant({
  variant,
  size,
  align,
}: CombinationOf<typeof backToTop>) {
  const area = useRef<HTMLElement | null>(null);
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
      <div className="h-44" />
      <BackToTop
        target={area}
        variant={variant}
        size={size}
        align={align}
        offset={2}
        showOn="always"
        showAfter={0}
      />
    </section>
  );
}
