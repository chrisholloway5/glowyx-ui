"use client";

import { Toolbar, ToolbarButton, ToolbarSpacer, ToolbarToggle } from "glowyx-ui";
import { GitBranchIcon, TriangleAlertIcon } from "lucide-react";
import { useState } from "react";

const small = "text-xs font-normal text-muted-foreground";

export default function ToolbarStatusLine() {
  const [spaces, setSpaces] = useState(2);
  return (
    <div className="w-full max-w-lg overflow-hidden rounded-lg border border-border">
      <pre className="whitespace-pre-wrap p-4 font-mono text-sm">
        {`function area(circle) {\n${" ".repeat(spaces)}return 3.14 * circle.r ** 2;\n}`}
      </pre>
      <Toolbar
        label="Status"
        size="sm"
        overflow="scroll"
        className="border-border border-t bg-muted/40 px-1"
      >
        <ToolbarButton tooltip="Change branch" className={small}>
          <GitBranchIcon className="size-3.5" />
          main
        </ToolbarButton>
        <ToolbarButton tooltip="Show problems" className={small}>
          <TriangleAlertIcon className="size-3.5" />2 warnings
        </ToolbarButton>
        <ToolbarSpacer />
        <ToolbarButton
          tooltip="Change the indent"
          className={small}
          onClick={() => setSpaces(spaces === 2 ? 4 : 2)}
        >
          {spaces} spaces
        </ToolbarButton>
        <ToolbarToggle defaultPressed className={small}>
          Wrap lines
        </ToolbarToggle>
      </Toolbar>
    </div>
  );
}
