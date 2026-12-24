"use client";

import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "glowyx-ui";
import {
  CircleIcon,
  MousePointer2Icon,
  PencilIcon,
  SquareIcon,
  TypeIcon,
  UndoIcon,
} from "lucide-react";
import { useState } from "react";

const tools = [
  { value: "select", name: "Select", keys: "v", icon: MousePointer2Icon },
  { value: "draw", name: "Draw", keys: "p", icon: PencilIcon },
  { value: "box", name: "Box", keys: "r", icon: SquareIcon },
  { value: "circle", name: "Circle", keys: "o", icon: CircleIcon },
  { value: "text", name: "Text", keys: "t", icon: TypeIcon },
];

export default function ToolbarVertical() {
  const [tool, setTool] = useState("draw");
  return (
    <div className="relative h-72 w-full max-w-md rounded-lg border border-border bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[1rem_1rem] p-3">
      <Toolbar label="Canvas" orientation="vertical" variant="floating">
        <ToolbarToggleGroup
          label="Tool"
          value={[tool]}
          // One of them is always in the hand.
          onValueChange={([next]) => next && setTool(next)}
        >
          {tools.map(({ value, name, keys, icon: Icon }) => (
            <ToolbarToggle key={value} value={value} tooltip={name} shortcut={keys}>
              <Icon />
            </ToolbarToggle>
          ))}
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <ToolbarButton tooltip="Undo" disabled>
          <UndoIcon />
        </ToolbarButton>
      </Toolbar>
    </div>
  );
}
