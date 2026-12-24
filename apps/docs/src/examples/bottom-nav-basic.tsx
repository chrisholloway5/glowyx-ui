"use client";

import { BottomNav, BottomNavItem } from "glowyx-ui";
import { CalendarDays, House, Map as MapIcon, UserRound } from "lucide-react";
import { useRef, useState } from "react";

const walks = [
  { name: "Round the reservoir", length: "6 km" },
  { name: "Mill lane and back", length: "4 km" },
  { name: "The ridge at sunrise", length: "11 km" },
  { name: "Three bridges", length: "8 km" },
  { name: "Old railway line", length: "14 km" },
  { name: "Orchards in bloom", length: "5 km" },
  { name: "Down to the harbour", length: "7 km" },
];

export default function BottomNavBasic() {
  const screen = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState("home");
  return (
    // Stands for the page. In an app, leave out target, hideFrom and this frame.
    <div
      ref={screen}
      className="flex h-110 w-full max-w-xs flex-col overflow-y-auto rounded-2xl border border-border bg-background"
    >
      <div className="flex-1 p-4">
        <h3 className="font-semibold text-xl capitalize">{place}</h3>
        <ul className="mt-2 divide-y divide-border">
          {walks.map(({ name, length }) => (
            <li key={name} className="flex justify-between gap-4 py-4 text-sm">
              {name}
              <span className="text-muted-foreground">{length}</span>
            </li>
          ))}
        </ul>
      </div>
      <BottomNav value={place} onValueChange={setPlace} target={screen} hideFrom={null}>
        <BottomNavItem value="home" label="Home" icon={<House />} />
        <BottomNavItem value="map" label="Map" icon={<MapIcon />} />
        <BottomNavItem value="calendar" label="Calendar" icon={<CalendarDays />} />
        <BottomNavItem value="profile" label="Profile" icon={<UserRound />} />
      </BottomNav>
    </div>
  );
}
