import { ResizableHandle, ResizablePanel, ResizablePanels } from "glowyx-ui";
import { FileText } from "lucide-react";

const files = ["about.md", "contact.md", "menu.md", "opening-hours.md"];

export default function ResizablePanelsThreePanes() {
  return (
    <ResizablePanels
      stackBelow="sm"
      className="w-full rounded-lg border border-border text-sm sm:h-80"
    >
      <ResizablePanel id="files" label="Files" defaultSize={168} minSize={120} collapsible>
        <ul className="p-1.5">
          {files.map((file) => (
            <li key={file} className="flex items-center gap-2 rounded-md p-1.5 first:bg-muted">
              <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="wrap-anywhere min-w-0">{file}</span>
            </li>
          ))}
        </ul>
      </ResizablePanel>
      <ResizableHandle variant="grip" label="Resize the files" />
      <ResizablePanel id="editor" label="Text of about.md" minSize={140}>
        <pre className="whitespace-pre-wrap p-4 font-mono text-xs leading-6">
          {"# About us\n\nWe bake **bread** by the river since 1987.\n\n- Rye\n- Spelt\n- Olive"}
        </pre>
      </ResizablePanel>
      <ResizableHandle variant="grip" label="Resize the preview" />
      <ResizablePanel id="preview" label="Preview" minSize={140}>
        <div className="space-y-2 p-4 leading-6">
          <h3 className="font-semibold text-lg">About us</h3>
          <p>
            We bake <strong>bread</strong> by the river since 1987.
          </p>
          <ul className="list-disc ps-5">
            <li>Rye</li>
            <li>Spelt</li>
            <li>Olive</li>
          </ul>
        </div>
      </ResizablePanel>
    </ResizablePanels>
  );
}
