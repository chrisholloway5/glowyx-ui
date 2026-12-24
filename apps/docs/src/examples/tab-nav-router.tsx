"use client";

import { TabNav, TabNavLink } from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const pages = [
  { href: "/boat", name: "Overview" },
  { href: "/boat/crew", name: "Crew" },
  { href: "/boat/log", name: "Logbook" },
  { href: "/boat/repairs", name: "Repairs" },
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
        event.preventDefault();
        onFollow(href);
      }}
    />
  );
}

export default function TabNavRouter() {
  const [path, setPath] = useState("/boat/crew/anna");
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <TabNav label="The boat" path={path}>
        {pages.map(({ href, name }) => (
          <TabNavLink key={href} href={href} render={<Link onFollow={setPath} />}>
            {name}
          </TabNavLink>
        ))}
      </TabNav>
      <p className="text-muted-foreground text-sm">You are on {path}</p>
    </div>
  );
}
