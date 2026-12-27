"use client";

import { Checkbox, Label, useSelection } from "glowyx-ui";

const people = ["Ada Lovelace", "Grace Hopper", "Alan Turing"];

export default function UseSelectionBasic() {
  const selection = useSelection({ ids: people });

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Label>
        <Checkbox {...selection.allProps} />
        Everybody
      </Label>
      <ul className="flex flex-col gap-2 border-border border-t pt-3">
        {people.map((name) => (
          <li key={name}>
            <Label>
              <Checkbox {...selection.itemProps(name)} />
              {name}
            </Label>
          </li>
        ))}
      </ul>
      <p role="status" className="text-muted-foreground text-sm">
        {selection.count} chosen
      </p>
    </div>
  );
}
