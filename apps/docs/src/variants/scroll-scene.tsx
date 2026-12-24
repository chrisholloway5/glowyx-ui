import { ScrollBox, ScrollScene, ScrollSceneStage } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type scrollScene from "../content/items/scroll-scene.ts";

/** Each in a small box that scrolls, whose height is the scene's screen. */
export default function ScrollSceneVariant({ align }: CombinationOf<typeof scrollScene>) {
  return (
    <ScrollBox
      axis="y"
      label={`A scene with its content at the ${align}`}
      className="h-44 w-56 rounded-md border border-border bg-card text-card-foreground [--glowyx-sticky-top:0px]"
    >
      <ScrollScene align={align} length={1} aria-label="Lighthouse">
        <ScrollSceneStage className="p-4">
          <p className="font-semibold text-xl tracking-tight">The light turns</p>
          <span className="mt-2 block h-1 w-full origin-left scale-x-(--scene) rounded-full bg-primary rtl:origin-right forced-colors:bg-[Highlight]" />
        </ScrollSceneStage>
      </ScrollScene>
    </ScrollBox>
  );
}
