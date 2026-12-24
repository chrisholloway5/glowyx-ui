"use client";

import { EditNotice, Label, Switch } from "glowyx-ui";
import { useState } from "react";

const team = [
  { id: "ana", name: "Ana Silva" },
  { id: "ben", name: "Ben Okoro" },
  { id: "cleo", name: "Cleo Diaz" },
];

export default function EditNoticeViewing() {
  const [here, setHere] = useState(["ana", "ben"]);
  const people = team.filter(({ id }) => here.includes(id));
  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <div className="flex min-h-24 flex-col items-start gap-2">
        <h3 className="font-semibold text-lg">Order 1042</h3>
        <EditNotice status={people.length > 0 ? "viewing" : null} people={people} size="sm" />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {team.map(({ id, name }) => (
          <Label key={id}>
            <Switch
              checked={here.includes(id)}
              onCheckedChange={(on) =>
                setHere(on ? [...here, id] : here.filter((other) => other !== id))
              }
            />
            {name}
          </Label>
        ))}
      </div>
    </div>
  );
}
