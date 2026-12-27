"use client";

import { AdjacencyMatrix } from "glowyx-ui";
import { useState } from "react";

const teams = {
  Design: ["Ada", "Bo", "Cleo", "Dan"],
  Research: ["Eli", "Fay", "Gus"],
  Sales: ["Hana", "Ivo", "Jun", "Kim", "Lou"],
};

const people = Object.entries(teams).flatMap(([group, names]) =>
  names.map((name) => ({ id: name, group })),
);

const talks: [string, string, number][] = [
  ["Ada", "Bo", 9],
  ["Ada", "Cleo", 7],
  ["Ada", "Eli", 4],
  ["Bo", "Dan", 6],
  ["Cleo", "Dan", 8],
  ["Bo", "Cleo", 3],
  ["Eli", "Fay", 9],
  ["Eli", "Gus", 5],
  ["Fay", "Gus", 7],
  ["Fay", "Kim", 2],
  ["Hana", "Ivo", 6],
  ["Hana", "Jun", 8],
  ["Ivo", "Kim", 4],
  ["Jun", "Kim", 7],
  ["Jun", "Lou", 5],
  ["Lou", "Ada", 1],
];

const links = talks.map(([source, target, value]) => ({ source, target, value }));

export default function AdjacencyMatrixOrdered() {
  const [pair, setPair] = useState<string | null>(null);
  return (
    <AdjacencyMatrix
      nodes={people}
      links={links}
      directed={false}
      colorBy="group"
      orderSelect
      value={pair}
      onValueChange={setPair}
      label="Who works with whom"
      linkLabel="{from} and {to}: {value} hours a week"
      noLinkLabel="{from} and {to}: nothing together"
      noValueLabel="Nothing"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
