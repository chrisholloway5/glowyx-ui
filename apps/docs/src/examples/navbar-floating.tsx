"use client";

import { Button, Navbar, NavbarActions, NavbarBrand, NavbarContent, NavbarLink } from "glowyx-ui";
import { Leaf } from "lucide-react";
import { useRef } from "react";

const letters = [
  "In March we prune the apple trees. What we cut off goes to the rabbits next door.",
  "In May the bees arrive, eleven boxes on a trailer, and stay until the lime trees are over.",
  "In August we open the gate at six. People pick what they can carry and weigh it by the shed.",
  "In October the press runs day and night, and the whole valley smells of it.",
];

export default function NavbarFloating() {
  const page = useRef<HTMLDivElement>(null);
  return (
    // Stands for the page. On your own, leave out target and this frame.
    <div
      ref={page}
      className="h-80 w-full overflow-y-auto rounded-xl border border-border bg-background"
    >
      <Navbar variant="floating" hideOnScroll target={page}>
        <NavbarBrand>
          <Leaf aria-hidden="true" className="size-5 text-primary" />
          Lindenhof
        </NavbarBrand>
        <NavbarContent label="Main" align="end" showFrom="md">
          <NavbarLink href="#orchard" current>
            The orchard
          </NavbarLink>
          <NavbarLink href="#juice">Juice</NavbarLink>
        </NavbarContent>
        <NavbarActions>
          <Button size="sm" variant="outline">
            Visit us
          </Button>
        </NavbarActions>
      </Navbar>
      <div className="mx-auto flex max-w-prose flex-col gap-8 px-6 py-10">
        <h3 className="font-semibold text-2xl">A year in the orchard</h3>
        {letters.map((letter) => (
          <p key={letter} className="text-lg">
            {letter}
          </p>
        ))}
      </div>
    </div>
  );
}
