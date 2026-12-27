"use client";

import { Checkbox, useSelection } from "glowyx-ui";

const people = [
  { id: "ada", name: "Ada Lovelace" },
  { id: "grace", name: "Grace Hopper" },
  { id: "alan", name: "Alan Turing" },
];

export default function UseSelectionBasic() {
  const selection = useSelection({ ids: people.map((person) => person.id) });
  return (
    <div className="w-full max-w-sm rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <Checkbox aria-label="Choose every person" {...selection.allProps} />
        <span className="text-sm">
          {selection.count === 0 ? "No one chosen" : `${selection.count} chosen`}
        </span>
      </div>
      <ul className="mt-2 flex flex-col gap-2">
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-2">
            <Checkbox aria-label={`Choose ${person.name}`} {...selection.itemProps(person.id)} />
            <span className="text-sm">{person.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
