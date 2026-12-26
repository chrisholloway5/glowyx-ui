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
      className="after:hidden [&>[data-slot=navbar-row]]:h-auto [&>[data-slot=navbar-row]]:min-h-16 [&>[data-slot=navbar-row]]:py-3 max-md:[&>[data-slot=navbar-row]]:flex-wrap max-md:[&_[data-slot=navbar-side]]:flex-[1_1_0]"
    >
      <NavbarBrand
        href={home}
        homeLabel={words.home}
        className="title text-lg leading-tight lg:w-52"
      >
        {/* All of it, on two lines if it must: here a name is never cut off. */}
        <span className="wrap-anywhere min-w-0">{name}</span>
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
        <ThemeToggle
          label={words.dark}
          onValueChange={(mode) => setMode(mode)}
          className="noscript:hidden"
        />
      </NavbarActions>
    </Navbar>
  );
}
