"use client";

import { useHover } from "glowyx-ui";
import { useRef, useState } from "react";

const people = [
  { name: "Noor Haddad", role: "Designs the sign-up pages" },
  { name: "Tomas Lind", role: "Looks after the billing service" },
  { name: "Ama Mensah", role: "Writes the help articles" },
];

function Person({ name, role }: { name: string; role: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const hovered = useHover(ref);
  const [focused, setFocused] = useState(false);

  return (
    <li>
      <button
        ref={ref}
        type="button"
        className="flex min-h-16 w-full flex-col items-start justify-center rounded-md border border-border px-3 py-2 text-start focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <span className="font-medium">{name}</span>
        {(hovered || focused) && <span className="text-muted-foreground text-sm">{role}</span>}
      </button>
    </li>
  );
}

export default function UseHoverBasic() {
  return (
    <ul className="flex w-full max-w-xs flex-col gap-2" aria-label="Team">
      {people.map((person) => (
        <Person key={person.name} {...person} />
      ))}
    </ul>
  );
}
