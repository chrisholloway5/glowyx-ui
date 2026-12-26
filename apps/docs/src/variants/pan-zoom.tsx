import { PanZoom, PanZoomContent, PanZoomControls, PanZoomMinimap } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type panZoom from "../content/items/pan-zoom.ts";

/** Each as far to the corner as the bounds let it go, or further. */
const views = {
  cover: { x: 0.25, y: 0.25, zoom: 2 },
  contain: { x: 0, y: 0.1, zoom: 2 },
  none: { x: -0.1, y: -0.05, zoom: 2 },
};

function Drawing() {
  return (
    <svg viewBox="0 0 800 500" aria-hidden="true">
      <path d="M0 0H800V500H0z" className="fill-card" />
      <path
        d="M40 40H760V460H40zM40 250H300M420 250H760M420 40V460"
        className="fill-none stroke-10 stroke-foreground"
      />
      <circle cx="230" cy="150" r="50" className="fill-primary/60" />
      <path d="M520 330h150v70H520z" className="fill-primary/25" />
    </svg>
  );
}

export default function PanZoomVariant({
  controls,
  minimap,
  bounds,
}: CombinationOf<typeof panZoom>) {
  return (
    <PanZoom label="Plan" bounds={bounds} defaultView={views[bounds]} className="w-80 max-w-full">
      <PanZoomContent width={800} height={500}>
        <Drawing />
      </PanZoomContent>
      {controls === "none" ? null : (
        <PanZoomControls parts={controls === "full" ? undefined : ["in", "out", "fit"]} />
      )}
      {minimap === "shown" ? (
        <PanZoomMinimap size="sm">
          <Drawing />
        </PanZoomMinimap>
      ) : null}
    </PanZoom>
  );
}
