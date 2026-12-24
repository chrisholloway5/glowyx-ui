import { HoverFill } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type hoverFill from "../content/items/hover-fill.ts";

export default function HoverFillVariant({ from, shape, state }: CombinationOf<typeof hoverFill>) {
  return (
    <a
      href="#visit"
      aria-current={state === "current" ? "page" : undefined}
      className="relative isolate inline-block rounded-full border border-input px-5 py-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-[current=page]:text-primary-foreground"
    >
      <HoverFill from={from} shape={shape} />
      Plan a visit
    </a>
  );
}
