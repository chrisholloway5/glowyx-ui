"use client";

import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenuContent,
  MenuItem,
  Slider,
  SliderLabel,
} from "glowyx-ui";
import { useState } from "react";

const menus = [
  { name: "Song", items: ["New", "Open", "Save a copy"] },
  { name: "Edit", items: ["Cut", "Copy", "Paste"] },
  { name: "Track", items: ["Add a track", "Mute all", "Join tracks"] },
  { name: "Effects", items: ["Echo", "Reverb", "Equaliser"] },
  { name: "Window", items: ["Mixer", "Piano roll"] },
  { name: "Help", items: ["Keys", "First steps"] },
];

export default function MenubarNarrow() {
  const [width, setWidth] = useState(50);
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <div style={{ width: `${width}%` }}>
        <Menubar label="Studio" variant="framed">
          {menus.map(({ name, items }) => (
            <MenubarMenu key={name}>
              <MenubarTrigger>{name}</MenubarTrigger>
              <MenuContent>
                {items.map((item) => (
                  <MenuItem key={item}>{item}</MenuItem>
                ))}
              </MenuContent>
            </MenubarMenu>
          ))}
        </Menubar>
      </div>
      <Slider value={width} onValueChange={setWidth} min={30} max={100} className="max-w-xs">
        <SliderLabel>Width of the window</SliderLabel>
      </Slider>
    </div>
  );
}
