"use client";

import { NavList, NavListItem, NavListLink, NavListSub, NavListSubTrigger } from "glowyx-ui";
import { type MouseEvent, useState } from "react";

export default function NavListNested() {
  const [path, setPath] = useState("/docs/theming/colours");

  // Stands for your router, so that the example stays on this page.
  function follow(event: MouseEvent<HTMLElement>) {
    const href = (event.target as Element).closest("a")?.getAttribute("href");
    if (!href) return;
    event.preventDefault();
    setPath(href);
  }

  return (
    <NavList label="Documentation" variant="line" path={path} onClick={follow} className="max-w-64">
      <NavListItem>
        <NavListLink href="/docs/installation">Installation</NavListLink>
      </NavListItem>
      {/* A branch with a page of its own: a link, and an arrow beside it. */}
      <NavListItem value="/docs/theming">
        <NavListLink href="/docs/theming">Theming</NavListLink>
        <NavListSubTrigger />
        <NavListSub>
          <NavListItem>
            <NavListLink href="/docs/theming/colours">Colours</NavListLink>
          </NavListItem>
          <NavListItem>
            <NavListLink href="/docs/theming/dark-mode">Dark mode</NavListLink>
          </NavListItem>
        </NavListSub>
      </NavListItem>
      {/* One without: the whole row opens it. */}
      <NavListItem value="/docs/guides">
        <NavListSubTrigger>Guides</NavListSubTrigger>
        <NavListSub>
          <NavListItem>
            <NavListLink href="/docs/guides/forms">Forms</NavListLink>
          </NavListItem>
          <NavListItem value="/docs/guides/servers">
            <NavListSubTrigger>Servers</NavListSubTrigger>
            <NavListSub>
              <NavListItem>
                <NavListLink href="/docs/guides/servers/streaming">Streaming</NavListLink>
              </NavListItem>
              <NavListItem>
                <NavListLink href="/docs/guides/servers/static">Static export</NavListLink>
              </NavListItem>
            </NavListSub>
          </NavListItem>
        </NavListSub>
      </NavListItem>
    </NavList>
  );
}
