"use client";

import { Dock, DockItem } from "glowyx-ui";
import { Eraser, PenLine, Square, Undo2 } from "lucide-react";
import { useState } from "react";

const tools = [
  { name: "Draw", icon: <PenLine /> },
  { name: "Shape", icon: <Square /> },
  { name: "Erase", icon: <Eraser /> },
];

export default function DockTools() {
  const [tool, setTool] = useState("Draw");

  return (
    <Dock
      label="Drawing tools"
      className="mt-6"
      // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
      render={<div role="group" />}
    >
      {tools.map(({ name, icon }) => (
        <DockItem
          key={name}
          label={name}
          aria-pressed={tool === name}
          className="aria-pressed:text-foreground"
          onClick={() => setTool(name)}
        >
          {icon}
        </DockItem>
      ))}
      <DockItem label="Undo" disabled>
        <Undo2 />
      </DockItem>
    </Dock>
  );
}
