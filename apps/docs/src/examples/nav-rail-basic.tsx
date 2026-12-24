"use client";

import { NavRail, NavRailContent, NavRailItem, SidebarProvider, SidebarTrigger } from "glowyx-ui";
import { CalendarDays, ChefHat, ClipboardList, Users, Wheat } from "lucide-react";
import { type MouseEvent, useState } from "react";

const areas = [
  { href: "/orders", label: "Orders", icon: <ClipboardList />, badge: 12, badgeLabel: "12 open" },
  { href: "/baking", label: "Baking plan", icon: <ChefHat /> },
  { href: "/stock", label: "Stock", icon: <Wheat />, badge: true, badgeLabel: "flour is low" },
  { href: "/shifts", label: "Shifts", icon: <CalendarDays /> },
  { href: "/staff", label: "Staff", icon: <Users /> },
];

export default function NavRailBasic() {
  // In an app this is the address, and your router follows the links.
  const [path, setPath] = useState("/orders");
  const follow = (event: MouseEvent<HTMLElement>, href: string) => {
    event.preventDefault();
    setPath(href);
  };
  return (
    <SidebarProvider className="h-96 min-h-0 overflow-clip rounded-lg border border-border">
      <NavRail label="Bakery" path={path}>
        <NavRailContent>
          {areas.map((area) => (
            <NavRailItem key={area.href} {...area} onClick={(event) => follow(event, area.href)} />
          ))}
        </NavRailContent>
      </NavRail>
      <main className="min-w-0 flex-1 overflow-y-auto p-6">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">
            {areas.find(({ href }) => href === path)?.label}
          </h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          The ovens are on from four. Rye goes in first, and the rolls when the shop opens.
        </p>
      </main>
    </SidebarProvider>
  );
}
