"use client";

import { ExpandingButton } from "glowyx-ui";
import { Crop, Eraser, Paintbrush, Type } from "lucide-react";
import { useState } from "react";

const tools = [
  { name: "Crop", icon: <Crop /> },
  { name: "Brush", icon: <Paintbrush /> },
  { name: "Text", icon: <Type /> },
  { name: "Eraser", icon: <Eraser /> },
];

export default function ExpandingButtonToolbar() {
  const [tool, setTool] = useState("Brush");
  return (
    <fieldset className="flex gap-1 rounded-full border border-border p-1">
      <legend className="sr-only">Tool</legend>
      {tools.map(({ name, icon }) => (
        <ExpandingButton
          key={name}
          icon={icon}
          label={name}
          variant={tool === name ? "secondary" : "ghost"}
          expandOn="none"
          expanded={tool === name}
          aria-pressed={tool === name}
          onClick={() => setTool(name)}
        />
      ))}
    </fieldset>
  );
}
