"use client";

import {
  AnimatedCalendarIcon,
  AnimatedDashboardIcon,
  AnimatedFlagIcon,
  AnimatedHomeIcon,
  AnimatedLayersIcon,
  AnimatedMapPinIcon,
  AnimatedNewspaperIcon,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
} from "glowyx-ui";
import { useState } from "react";

const pages = [
  { name: "Home", Icon: AnimatedHomeIcon },
  { name: "Dashboard", Icon: AnimatedDashboardIcon },
  { name: "Calendar", Icon: AnimatedCalendarIcon },
  { name: "Building sites", Icon: AnimatedMapPinIcon },
  { name: "Plans", Icon: AnimatedLayersIcon },
  { name: "Milestones", Icon: AnimatedFlagIcon },
  { name: "News", Icon: AnimatedNewspaperIcon },
];

export default function AnimatedNavigationSidebar() {
  const [current, setCurrent] = useState("Dashboard");
  return (
    <div className="w-full max-w-64 rounded-xl border border-border bg-card p-2">
      <NavList label="Pages">
        {pages.map(({ name, Icon }) => (
          <NavListItem key={name}>
            <NavListLink
              href="#"
              current={name === current}
              onClick={(event) => {
                event.preventDefault();
                setCurrent(name);
              }}
            >
              <NavListIcon>
                <Icon look={name === current ? "duotone" : "line"} />
              </NavListIcon>
              {name}
            </NavListLink>
          </NavListItem>
        ))}
      </NavList>
    </div>
  );
}
