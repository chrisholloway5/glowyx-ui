"use client";

import {
  Badge,
  WorkspaceSwitcher,
  WorkspaceSwitcherContent,
  WorkspaceSwitcherItem,
  WorkspaceSwitcherTrigger,
} from "glowyx-ui";
import { type ComponentProps, useEffect, useState } from "react";

const teams = [
  { id: "harbour", name: "Harbour Team", detail: "12 people", href: "/t/harbour", unread: 0 },
  { id: "lakeside", name: "Lakeside Clinic", detail: "38 people", href: "/t/lakeside", unread: 4 },
  { id: "night", name: "Night Shift", detail: "5 people", href: "/t/night", unread: 1 },
];

/** Stands for your router's link, such as the one from next/link. */
function Link({
  href = "",
  onFollow,
  ...props
}: ComponentProps<"a"> & { onFollow: (href: string) => void }) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        props.onClick?.(event);
        event.preventDefault();
        onFollow(href);
      }}
    />
  );
}

export default function WorkspaceSwitcherLinks() {
  const [path, setPath] = useState("/t/harbour");
  // Stands for a router: the new page takes a moment to come.
  const [next, setNext] = useState(path);
  useEffect(() => {
    const timer = setTimeout(() => setPath(next), 1200);
    return () => clearTimeout(timer);
  }, [next]);

  return (
    <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
      <WorkspaceSwitcher
        items={teams}
        value={teams.find(({ href }) => href === path)?.id ?? null}
        switching={next !== path}
        labels={{ trigger: "Team" }}
      >
        <WorkspaceSwitcherTrigger variant="plain" size="sm" />
        <WorkspaceSwitcherContent
          renderItem={(team: (typeof teams)[number]) => (
            <WorkspaceSwitcherItem item={team} render={<Link onFollow={setNext} />}>
              {team.unread > 0 && <Badge variant="secondary">{team.unread} new</Badge>}
            </WorkspaceSwitcherItem>
          )}
        />
      </WorkspaceSwitcher>
      <span className="text-muted-foreground text-sm">You are on {path}</span>
    </div>
  );
}
