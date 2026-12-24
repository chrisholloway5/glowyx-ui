"use client";

import {
  Slider,
  SliderLabel,
  Tabs,
  TabsContent,
  TabsIndicator,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import { useState } from "react";

const parts = ["Overview", "Orders", "Products", "Customers", "Discounts", "Reports", "Staff"];

export default function TabsMenu() {
  const [width, setWidth] = useState(60);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Tabs defaultValue="Reports" style={{ width: `${width}%` }}>
        <TabsList variant="line" overflow="menu" aria-label="Shop">
          {parts.map((part) => (
            <TabsTrigger key={part} value={part}>
              {part}
            </TabsTrigger>
          ))}
          <TabsIndicator />
        </TabsList>
        {parts.map((part) => (
          <TabsContent key={part} value={part} className="text-sm">
            {part} of the last thirty days.
          </TabsContent>
        ))}
      </Tabs>
      <Slider value={width} onValueChange={setWidth} min={40} max={100} className="max-w-xs">
        <SliderLabel>Width of the row</SliderLabel>
      </Slider>
    </div>
  );
}
