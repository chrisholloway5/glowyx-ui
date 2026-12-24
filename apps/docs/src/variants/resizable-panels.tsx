import { ResizableHandle, ResizablePanel, ResizablePanels } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type resizablePanels from "../content/items/resizable-panels.ts";

export default function ResizablePanelsVariant({
  orientation,
  handle,
  state,
}: CombinationOf<typeof resizablePanels>) {
  const cards = handle === "gap";
  const card = cards ? "h-full rounded-md border border-border bg-card p-3" : "p-3";
  const strip = cards ? "h-full rounded-md border border-border bg-muted" : "h-full bg-muted";
  return (
    <ResizablePanels
      orientation={orientation}
      disabled={state === "disabled"}
      className={`h-36 w-56 max-w-full text-sm ${cards ? "" : "overflow-hidden rounded-lg border border-border"}`}
    >
      <ResizablePanel
        defaultSize="40%"
        collapsible
        collapsedSize={16}
        defaultOpen={state !== "collapsed"}
      >
        {state === "collapsed" ? <div className={strip} /> : <div className={card}>List</div>}
      </ResizablePanel>
      <ResizableHandle variant={handle} label="Resize the list" />
      <ResizablePanel>
        <div className={card}>Page</div>
      </ResizablePanel>
    </ResizablePanels>
  );
}
