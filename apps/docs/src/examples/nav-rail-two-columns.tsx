"use client";

import {
  NavList,
  NavListBadge,
  NavListItem,
  NavListLink,
  NavRail,
  NavRailContent,
  NavRailItem,
  NavRailPanel,
  SidebarProvider,
  SidebarTrigger,
} from "glowyx-ui";
import { BookOpen, FolderClosed, Mail } from "lucide-react";
import { type MouseEvent, useState } from "react";

const areas = [
  {
    value: "/letters",
    label: "Letters",
    icon: <Mail />,
    pages: [
      { name: "Inbox", href: "/letters/inbox", unread: 4 },
      { name: "Drafts", href: "/letters/drafts" },
      { name: "Sent", href: "/letters/sent" },
    ],
  },
  {
    value: "/files",
    label: "Files",
    icon: <FolderClosed />,
    pages: [
      { name: "Contracts", href: "/files/contracts" },
      { name: "Minutes of the board", href: "/files/minutes" },
      { name: "Photographs", href: "/files/photographs" },
    ],
  },
  {
    value: "/library",
    label: "Library",
    icon: <BookOpen />,
    pages: [
      { name: "On loan", href: "/library/on-loan" },
      { name: "Shelves", href: "/library/shelves" },
    ],
  },
];
const pages = areas.flatMap((area) => area.pages);

export default function NavRailTwoColumns() {
  // In an app this is the address, and your router follows the links.
  const [path, setPath] = useState("/letters/inbox");
  const follow = (event: MouseEvent<HTMLElement>, href: string) => {
    event.preventDefault();
    setPath(href);
  };
  return (
    <SidebarProvider className="h-96 min-h-0 overflow-clip rounded-lg border border-border">
      <NavRail path={path} panelWidth="13rem">
        <NavRailContent>
          {areas.map(({ value, label, icon }) => (
            <NavRailItem key={value} value={value} label={label} icon={icon} />
          ))}
        </NavRailContent>
        {areas.map((area) => (
          <NavRailPanel key={area.value} value={area.value} label={area.label}>
            <NavList label={area.label} path={path}>
              {area.pages.map(({ name, href, ...page }) => (
                <NavListItem key={href}>
                  <NavListLink href={href} onClick={(event) => follow(event, href)}>
                    {name}
                    {"unread" in page && (
                      <NavListBadge value={page.unread} label={`${page.unread} unread`} />
                    )}
                  </NavListLink>
                </NavListItem>
              ))}
            </NavList>
          </NavRailPanel>
        ))}
      </NavRail>
      <main className="min-w-0 flex-1 overflow-y-auto p-6">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">{pages.find(({ href }) => href === path)?.name}</h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          Look into another area without leaving this page. Press the one that is open to fold its
          column.
        </p>
      </main>
    </SidebarProvider>
  );
}
