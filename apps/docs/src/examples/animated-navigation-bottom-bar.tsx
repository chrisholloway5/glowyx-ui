"use client";

import {
  AnimatedCalendarIcon,
  AnimatedCompassIcon,
  AnimatedHomeIcon,
  AnimatedRouteIcon,
  BottomNav,
  BottomNavItem,
} from "glowyx-ui";
import { useRef, useState } from "react";

const places = [
  { value: "home", label: "Home", Icon: AnimatedHomeIcon },
  { value: "explore", label: "Explore", Icon: AnimatedCompassIcon },
  { value: "tours", label: "Tours", Icon: AnimatedRouteIcon },
  { value: "calendar", label: "Calendar", Icon: AnimatedCalendarIcon },
];

export default function AnimatedNavigationBottomBar() {
  const screen = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState("home");
  return (
    // Stands for the phone. In an app, leave out target, hideFrom and this frame.
    <div
      ref={screen}
      className="flex h-64 w-full max-w-xs flex-col overflow-y-auto rounded-2xl border border-border bg-background"
    >
      <p className="flex-1 p-4 font-semibold text-xl capitalize">{place}</p>
      <BottomNav value={place} onValueChange={setPlace} target={screen} hideFrom={null}>
        {places.map(({ value, label, Icon }) => (
          <BottomNavItem
            key={value}
            value={value}
            label={label}
            icon={<Icon />}
            currentIcon={<Icon look="duotone" />}
          />
        ))}
      </BottomNav>
    </div>
  );
}
