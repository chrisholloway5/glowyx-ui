"use client";

import { BreadcrumbsTrail, Slider, SliderLabel } from "glowyx-ui";
import { useState } from "react";

const trail = [
  { label: "Files", href: "#files" },
  { label: "Projects", href: "#projects" },
  { label: "Harbour museum", href: "#museum" },
  { label: "Exhibitions", href: "#exhibitions" },
  { label: "Spring 2027", href: "#spring" },
  { label: "Photographs", href: "#photographs" },
  { label: "Opening night" },
];

export default function BreadcrumbsMenuFold() {
  const [width, setWidth] = useState(60);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <div
        className="min-w-52 rounded-lg border border-border bg-card px-4 py-3"
        style={{ width: `${width}%` }}
      >
        <BreadcrumbsTrail items={trail} phone="fold" />
      </div>
      <Slider value={width} onValueChange={setWidth} min={35} max={100} className="max-w-xs">
        <SliderLabel>Width of the card</SliderLabel>
      </Slider>
    </div>
  );
}
