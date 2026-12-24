"use client";

import { usePathname } from "next/navigation";
import { type MainLink, mainLinkAt } from "./nav";
import { SiteLink } from "./site-link";

/** The header's links, from 1024 px. The one for the part of the site you are in has a line under it. */
export function MainNav({ links }: { links: readonly MainLink[] }) {
  const here = mainLinkAt(links, usePathname());
  return (
    <nav aria-label="Main" data-main-nav="" className="main-nav hidden lg:flex print:hidden">
      {links.map(({ href, title }) => (
        <SiteLink key={href} href={href} aria-current={href === here ? "true" : undefined}>
          {title}
        </SiteLink>
      ))}
    </nav>
  );
}
