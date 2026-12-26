"use client";

import {
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
  ThemeToggle,
  useTheme,
} from "glowyx-ui";
import { usePathname } from "next/navigation";
import { addressOf } from "@/content/address";
import type { Page } from "@/content/site";
import { words } from "@/content/words";

export interface SiteHeaderProps {
  name: string;
  /** The address of the first page. */
  home: string;
  menu: readonly Page[];
}

/** The name in the margin and the pages beside it. On a phone the pages take a row of their own, so nobody has to open a menu. */
export function SiteHeader({ name, home, menu }: SiteHeaderProps) {
  const { setMode } = useTheme();
  return (
    <Navbar
      position="static"
      width="xl"
      height="lg"
      path={addressOf(usePathname())}
      className="after:hidden [&>[data-slot=navbar-row]]:py-3 max-md:[&>[data-slot=navbar-row]]:flex-wrap"
    >
      <NavbarBrand
        href={home}
        className="font-(family-name:--font-heading) text-lg tracking-tight lg:w-52 [&>span]:md:max-w-none"
      >
        {name}
      </NavbarBrand>
      <NavbarContent
        label={words.menu}
        className="max-md:-ms-3 max-md:order-last max-md:w-full lg:ms-4 xl:ms-8"
      >
        {menu.map(({ title, href }) => (
          <NavbarLink key={href} href={href}>
            {title}
          </NavbarLink>
        ))}
      </NavbarContent>
      <NavbarActions>
        <ThemeToggle onValueChange={(mode) => setMode(mode)} />
      </NavbarActions>
    </Navbar>
  );
}
