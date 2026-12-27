"use client";

import {
  Button,
  MobileNav,
  MobileNavContent,
  MobileNavGroup,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
} from "glowyx-ui";
import { Bike, MapPinned, Mountain, Tent } from "lucide-react";
import { useRef } from "react";

const tours = [
  {
    href: "/tours/day",
    title: "A day out",
    description: "Forty kilometres, back for dinner.",
    icon: <Bike />,
  },
  {
    href: "/tours/week",
    title: "A week",
    description: "From the source to the sea.",
    icon: <MapPinned />,
  },
  {
    href: "/tours/camp",
    title: "With a tent",
    description: "We carry the luggage.",
    icon: <Tent />,
  },
  {
    href: "/tours/pass",
    title: "Over the pass",
    description: "For strong legs, June to September.",
    icon: <Mountain />,
  },
];
const pages = [
  { href: "/bikes", name: "Bikes" },
  { href: "/prices", name: "Prices" },
];
const path = "/tours/week";

export default function NavigationMenuHeader() {
  const page = useRef<HTMLDivElement>(null);
  return (
    // Stands for the page. On your own, leave out target and this frame.
    <div
      ref={page}
      className="h-96 w-full overflow-y-auto rounded-xl border border-border bg-background"
    >
      <Navbar target={page}>
        <NavbarBrand>Two Wheels</NavbarBrand>
        <NavbarContent align="center" showFrom="md">
          <NavigationMenu label="Main" path={path} align="center">
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Tours</NavigationMenuTrigger>
                <NavigationMenuContent columns={2}>
                  {tours.map((tour) => (
                    <NavigationMenuPanelLink key={tour.href} {...tour} />
                  ))}
                </NavigationMenuContent>
              </NavigationMenuItem>
              {pages.map(({ href, name }) => (
                <NavigationMenuItem key={href}>
                  <NavigationMenuLink href={href}>{name}</NavigationMenuLink>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </NavbarContent>
        <NavbarActions>
          <Button size="sm">Book</Button>
          <MobileNav path={path}>
            <MobileNavTrigger hideFrom="md" className="-me-2.5" />
            <MobileNavContent>
              <MobileNavList>
                <MobileNavGroup label="Tours">
                  {tours.map(({ href, title }) => (
                    <MobileNavLink key={href} href={href}>
                      {title}
                    </MobileNavLink>
                  ))}
                </MobileNavGroup>
                {pages.map(({ href, name }) => (
                  <MobileNavLink key={href} href={href}>
                    {name}
                  </MobileNavLink>
                ))}
              </MobileNavList>
            </MobileNavContent>
          </MobileNav>
        </NavbarActions>
      </Navbar>
      <div className="mx-auto flex max-w-prose flex-col gap-4 px-6 py-10">
        <h3 className="font-semibold text-2xl">A week along the river</h3>
        <p>
          Six stages of fifty kilometres each, nearly all of them on paths without cars. In the
          evening your bags are in your room, and there is a shed for the bikes.
        </p>
        <p>
          The first two days lead through the vineyards. After the lock at Marnheim the valley
          opens, and from there you can smell the sea when the wind is right.
        </p>
        <p>We ride from April until the clocks change. Bring gloves, the mornings are cold.</p>
      </div>
    </div>
  );
}
