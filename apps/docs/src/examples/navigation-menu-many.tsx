"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
  Slider,
  SliderLabel,
} from "glowyx-ui";
import { useState } from "react";

const departments = [
  { name: "Garden", pages: ["Seeds", "Tools", "Pots and soil"] },
  { name: "Kitchen", pages: ["Pans", "Knives", "Storage"] },
  { name: "Lamps" },
  { name: "Bathroom", pages: ["Towels", "Mirrors"] },
  { name: "Paint" },
  { name: "Offers" },
];
const addressOf = (name: string) => `/${name.toLowerCase().replaceAll(" ", "-")}`;

export default function NavigationMenuMany() {
  const [width, setWidth] = useState(60);
  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <div style={{ width: `${width}%` }}>
        <NavigationMenu label="Departments" variant="plain">
          <NavigationMenuList>
            {departments.map(({ name, pages }) => (
              <NavigationMenuItem key={name}>
                {pages ? (
                  <>
                    <NavigationMenuTrigger>{name}</NavigationMenuTrigger>
                    <NavigationMenuContent>
                      {pages.map((page) => (
                        <NavigationMenuPanelLink key={page} href={addressOf(page)} title={page} />
                      ))}
                    </NavigationMenuContent>
                  </>
                ) : (
                  <NavigationMenuLink href={addressOf(name)}>{name}</NavigationMenuLink>
                )}
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
      </div>
      <Slider value={width} onValueChange={setWidth} min={30} max={100} className="max-w-xs">
        <SliderLabel>Width of the window</SliderLabel>
      </Slider>
    </div>
  );
}
