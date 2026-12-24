"use client";

import { Slider, SliderLabel, TabNav, TabNavLink } from "glowyx-ui";
import { useState } from "react";

const pages = ["Overview", "Orders", "Products", "Customers", "Discounts", "Reports", "Staff"];

export default function TabNavMenu() {
  const [width, setWidth] = useState(60);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <div style={{ width: `${width}%` }}>
        <TabNav label="Shop" path="/shop/reports" overflow="menu">
          {pages.map((page) => (
            <TabNavLink key={page} href={`/shop/${page.toLowerCase()}`}>
              {page}
            </TabNavLink>
          ))}
        </TabNav>
      </div>
      <Slider value={width} onValueChange={setWidth} min={30} max={100} className="max-w-xs">
        <SliderLabel>Width of the row</SliderLabel>
      </Slider>
    </div>
  );
}
