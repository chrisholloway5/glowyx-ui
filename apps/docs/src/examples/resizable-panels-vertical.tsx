import { ResizableHandle, ResizablePanel, ResizablePanels } from "glowyx-ui";

const output = [
  "Checked 48 files",
  "2 warnings in menu.md",
  "Built 12 pages in 1.4 s",
  "Waiting for changes",
];

export default function ResizablePanelsVertical() {
  return (
    <ResizablePanels
      orientation="vertical"
      className="h-80 max-w-2xl overflow-hidden rounded-lg border border-border text-sm"
    >
      <ResizablePanel id="page" minSize={80}>
        <div className="p-4 leading-6">
          <h3 className="font-medium">menu.md</h3>
          <p className="mt-2 text-muted-foreground">
            Soup of the day, bread and butter. Ask at the counter what is in the oven.
          </p>
        </div>
      </ResizablePanel>
      <ResizableHandle label="Resize the output" />
      <ResizablePanel
        id="output"
        label="Output"
        defaultSize={120}
        minSize={56}
        maxSize="70%"
        collapsible
        className="bg-muted"
      >
        <div className="px-4 py-3 font-mono text-xs leading-6">
          {output.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </ResizablePanel>
    </ResizablePanels>
  );
}
