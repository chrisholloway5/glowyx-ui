import { ResizableHandle, ResizablePanel, ResizablePanels } from "glowyx-ui";
import type { ReactNode } from "react";

function Tile({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="wrap-break-word min-h-full rounded-lg border border-border bg-card p-4 text-card-foreground">
      <h3 className="font-medium">{title}</h3>
      <p className="mt-1 text-muted-foreground">{children}</p>
    </section>
  );
}

export default function ResizablePanelsNested() {
  return (
    <ResizablePanels className="h-80 w-full max-w-2xl text-sm">
      <ResizablePanel minSize={100}>
        <Tile title="Map">Two buses are late on the coast road.</Tile>
      </ResizablePanel>
      <ResizableHandle variant="gap" label="Resize the map" />
      <ResizablePanel minSize={100}>
        <ResizablePanels orientation="vertical">
          <ResizablePanel>
            <Tile title="Departures">The next one leaves at 14:20 from the harbour.</Tile>
          </ResizablePanel>
          <ResizableHandle variant="gap" label="Resize the departures" />
          <ResizablePanel>
            <Tile title="Drivers">Eleven on the road, two on their break.</Tile>
          </ResizablePanel>
        </ResizablePanels>
      </ResizablePanel>
    </ResizablePanels>
  );
}
