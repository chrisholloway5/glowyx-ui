"use client";

import {
  Button,
  MobileNav,
  MobileNavContent,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarLink,
} from "glowyx-ui";
import { Sailboat } from "lucide-react";
import { useRef } from "react";

const pages = [
  { name: "Courses", href: "/courses" },
  { name: "Boats", href: "/boats" },
  { name: "Prices", href: "/prices" },
];
const path = "/courses/beginners";

export default function NavbarWebsite() {
  const page = useRef<HTMLDivElement>(null);
  return (
    // Stands for the page. On your own, leave out target and this frame.
    <div
      ref={page}
      className="h-96 w-full overflow-y-auto rounded-xl border border-border bg-background"
    >
      <Navbar path={path} target={page}>
        <NavbarBrand>
          <Sailboat aria-hidden="true" className="size-5 text-primary" />
          Westwind Sailing
        </NavbarBrand>
        <NavbarContent label="Main" align="center" showFrom="md">
          {pages.map(({ name, href }) => (
            <NavbarLink key={href} href={href}>
              {name}
            </NavbarLink>
          ))}
        </NavbarContent>
        <NavbarActions>
          <Button variant="ghost" size="sm" className="max-md:hidden">
            Sign in
          </Button>
          <Button size="sm">Book</Button>
          <MobileNav path={path}>
            <MobileNavTrigger hideFrom="md" className="-me-2.5" />
            <MobileNavContent>
              <MobileNavList>
                {pages.map(({ name, href }) => (
                  <MobileNavLink key={href} href={href}>
                    {name}
                  </MobileNavLink>
                ))}
                <MobileNavLink href="/sign-in">Sign in</MobileNavLink>
              </MobileNavList>
            </MobileNavContent>
          </MobileNav>
        </NavbarActions>
      </Navbar>
      <div className="mx-auto flex max-w-prose flex-col gap-4 px-6 py-10">
        <h3 className="font-semibold text-2xl">Learn to sail in a week</h3>
        <p>
          Five mornings on the water, with four people to a boat. In the afternoon there is theory,
          and on Friday you take the boat out without us.
        </p>
        <p>
          You need warm clothes, shoes with a light sole and a towel. We have the oilskins and the
          life jackets, in all sizes.
        </p>
        <p>
          When the wind is too strong we mend sails and tie knots, and add a morning at the end.
          Nobody has gone home without having steered.
        </p>
        <p>The next course starts on the first Monday of May. Six places are left.</p>
      </div>
    </div>
  );
}
