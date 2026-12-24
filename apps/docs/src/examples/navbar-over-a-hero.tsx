"use client";

import { Button, Navbar, NavbarActions, NavbarBrand, NavbarContent, NavbarLink } from "glowyx-ui";
import { useRef } from "react";

export default function NavbarOverAHero() {
  const page = useRef<HTMLDivElement>(null);
  return (
    // The outer frame stands for the window and the inner one for the page.
    <div className="relative h-96 w-full overflow-clip rounded-xl border border-border [contain:paint]">
      {/* The picture is dark, whatever the mode is, so the text on it is light. */}
      <Navbar variant="clear" tone="light" target={page}>
        <NavbarBrand>Hotel Falkenau</NavbarBrand>
        <NavbarContent label="Main" align="center" showFrom="md">
          <NavbarLink href="#rooms">Rooms</NavbarLink>
          <NavbarLink href="#table">The table</NavbarLink>
          <NavbarLink href="#way">Finding us</NavbarLink>
        </NavbarContent>
        <NavbarActions>
          <Button size="sm">Book a room</Button>
        </NavbarActions>
      </Navbar>
      <section
        ref={page}
        aria-label="The page"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, and has nothing else for Tab.
        tabIndex={0}
        className="h-full overflow-y-auto bg-background focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring forced-colors:focus-visible:-outline-offset-2"
      >
        <div className="flex min-h-80 flex-col justify-end gap-2 bg-[linear-gradient(to_bottom,#141c33,#3c3a63_55%,#8a4f5d)] p-6 pt-20 text-white">
          <h3 className="font-semibold text-3xl">Twelve rooms above the lake</h3>
          <p className="max-w-prose">Open from Easter until the first snow closes the road.</p>
        </div>
        <div className="mx-auto flex max-w-prose flex-col gap-4 px-6 py-10">
          <p>
            The house was built for the engineers of the railway. The stairs still creak, and every
            window looks at the water.
          </p>
          <p>Breakfast is served until eleven, on the terrace when the weather lets us.</p>
          <p>
            The last boat of the evening waits for our guests. Tell the captain where you are
            staying.
          </p>
        </div>
      </section>
    </div>
  );
}
