import { ScrollBox, ScrollStage } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type scrollStage from "../content/items/scroll-stage.ts";

/** Each in a small box that scrolls, as it stands before anybody scrolls. */
export default function ScrollStageVariant({
  from,
  amount,
  bleed,
}: CombinationOf<typeof scrollStage>) {
  return (
    <ScrollBox
      axis="y"
      label={`${from}, ${amount}${bleed ? ", to the edges" : ""}`}
      className="h-80 w-64 rounded-md border border-border bg-background"
    >
      <p className="px-6 pt-4 pb-3 text-sm">A quiet morning</p>
      <ScrollStage from={from} amount={amount} bleed={bleed} start="load" className="mx-6">
        <div className="grid h-36 place-items-center rounded-xl border border-border bg-primary text-primary-foreground text-sm">
          The screen
        </div>
      </ScrollStage>
      <div className="h-64" />
    </ScrollBox>
  );
}
