"use client";

import {
  NavList,
  NavListItem,
  NavListLink,
  NavRail,
  NavRailContent,
  NavRailItem,
  NavRailPanel,
  SidebarProvider,
} from "glowyx-ui";
import { Map as MapIcon, Route, Star, UserRound } from "lucide-react";
import { type MouseEvent, useRef, useState } from "react";

const stops = ["Old mill", "Weir", "Beech wood", "Quarry lake", "Chapel", "Viaduct", "Station"];

export default function NavRailPhone() {
  const page = useRef<HTMLElement>(null);
  const [path, setPath] = useState("/map");
  const follow = (event: MouseEvent<HTMLElement>, href: string) => {
    event.preventDefault();
    setPath(href);
  };
  return (
    // The frame stands for the window. In an app, leave out its classes and `target`.
    <SidebarProvider className="h-110 min-h-0 overflow-clip rounded-lg border border-border [contain:paint]">
      <NavRail path={path} phone="bottom" target={page} panelWidth="12rem">
        <NavRailContent>
          <NavRailItem
            href="/map"
            label="Map"
            icon={<MapIcon />}
            onClick={(event) => follow(event, "/map")}
          />
          <NavRailItem value="/walks" label="Walks" icon={<Route />} />
          <NavRailItem
            href="/saved"
            label="Saved"
            icon={<Star />}
            badge={2}
            onClick={(event) => follow(event, "/saved")}
          />
          <NavRailItem
            href="/profile"
            label="Profile"
            icon={<UserRound />}
            onClick={(event) => follow(event, "/profile")}
          />
        </NavRailContent>
        <NavRailPanel value="/walks" label="Walks">
          <NavList label="Walks" path={path}>
            {["Short", "Half a day", "A whole day"].map((name, index) => (
              <NavListItem key={name}>
                <NavListLink
                  href={`/walks/${index}`}
                  onClick={(event) => follow(event, `/walks/${index}`)}
                >
                  {name}
                </NavListLink>
              </NavListItem>
            ))}
          </NavList>
        </NavRailPanel>
      </NavRail>
      {/* The bar at the bottom says how much room it takes. */}
      <main
        ref={page}
        aria-label="Along the river"
        className="min-w-0 flex-1 overflow-y-auto px-6 pt-6 pb-[calc(var(--glowyx-inset-bottom,0px)+1.5rem)]"
      >
        <h3 className="font-semibold text-lg">Along the river</h3>
        <ol className="mt-2 divide-y divide-border text-sm">
          {stops.map((stop) => (
            <li key={stop} className="py-4">
              {stop}
            </li>
          ))}
        </ol>
      </main>
    </SidebarProvider>
  );
}
