"use client";

import { BuyingGroup, type BuyingPerson } from "glowyx-ui";
import { useState } from "react";

const parts = [
  { id: "decides", label: "Decides", needed: true },
  { id: "pays", label: "Pays", needed: true },
  { id: "uses", label: "Uses" },
  { id: "advises", label: "Advises" },
];

const start: BuyingPerson[] = [
  {
    id: "lin",
    name: "Lin Berg",
    title: "Owner",
    part: "decides",
    stance: "for",
    tie: { with: "Ana Ruiz", strength: "strong", last: "2026-05-03T10:00:00Z" },
  },
  {
    id: "mo",
    name: "Mo Hart",
    title: "Head of the bakery",
    part: "uses",
    stance: "neutral",
    tie: { with: "Ben Ode", strength: "some" },
  },
  { id: "kim", name: "Kim Adler", title: "Books", part: "pays", stance: "unknown" },
];

export default function BuyingGroupBasic() {
  const [people, setPeople] = useState(start);
  return (
    <BuyingGroup
      className="w-full max-w-md"
      locale="en-US"
      parts={parts}
      people={people}
      onChange={(id, patch, row) =>
        setPeople((all) =>
          all.map((one) =>
            one.id === id && one.part === row.part ? ({ ...one, ...patch } as BuyingPerson) : one,
          ),
        )
      }
    />
  );
}
