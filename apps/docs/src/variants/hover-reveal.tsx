import { HoverReveal, HoverRevealContent, HoverRevealMedia, SeededArt } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type hoverReveal from "../content/items/hover-reveal.ts";

export default function HoverRevealVariant({
  from,
  cover,
  state,
}: CombinationOf<typeof hoverReveal>) {
  return (
    <HoverReveal from={from} cover={cover} defaultOpen={state === "open"} className="w-60">
      <HoverRevealMedia>
        <SeededArt seed="Harbour" variant="bands" />
      </HoverRevealMedia>
      <HoverRevealContent aside={state === "rest" ? "Harbour" : undefined}>
        {state === "open" && <p className="font-medium text-base">Harbour</p>}
        <p>Three colours on grey paper.</p>
      </HoverRevealContent>
    </HoverReveal>
  );
}
