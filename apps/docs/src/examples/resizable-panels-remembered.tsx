"use client";

import {
  Button,
  ResizableHandle,
  ResizablePanel,
  ResizablePanels,
  useResizablePanels,
} from "glowyx-ui";

function ResetSizes() {
  const { reset } = useResizablePanels();
  return (
    <Button size="sm" variant="outline" onClick={reset} className="mt-4">
      Reset the sizes
    </Button>
  );
}

export default function ResizablePanelsRemembered() {
  return (
    <ResizablePanels
      saveAs="example-reader"
      className="h-56 max-w-2xl overflow-hidden rounded-lg border border-border text-sm"
    >
      <ResizablePanel id="page" minSize={96}>
        <div className="wrap-break-word p-4 leading-6">
          <p>Move the line, then load this page again: it stays where you left it.</p>
          <ResetSizes />
        </div>
      </ResizablePanel>
      <ResizableHandle variant="grip" label="Resize the notes" />
      <ResizablePanel id="notes" label="Notes" defaultSize="35%" minSize={80} collapsible>
        <p className="wrap-break-word p-4 text-muted-foreground leading-6">
          Page 12: ask Tom about the bridge.
        </p>
      </ResizablePanel>
    </ResizablePanels>
  );
}
