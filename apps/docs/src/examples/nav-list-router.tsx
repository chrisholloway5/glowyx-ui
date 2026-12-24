"use client";

import { NavList, NavListItem, NavListLink } from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const pages = [
  { href: "/", name: "Overview" },
  { href: "/team", name: "Team" },
  { href: "/teams", name: "All teams" },
  { href: "/billing", name: "Billing" },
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

export default function NavListRouter() {
  // Your router knows both: usePathname() and useLinkStatus() in Next.js, for example.
  const [path, setPath] = useState("/team/roles");
  const [next, setNext] = useState<string>();

  function follow(href: string) {
    setNext(href);
    setTimeout(() => {
      setPath(href);
      setNext(undefined);
    }, 800);
  }

  return (
    <NavList label="Workspace" path={path} className="max-w-60">
      {pages.map(({ href, name }) => (
        <NavListItem key={href}>
          <NavListLink href={href} pending={next === href} render={<Link onFollow={follow} />}>
            {name}
          </NavListLink>
        </NavListItem>
      ))}
    </NavList>
  );
}
