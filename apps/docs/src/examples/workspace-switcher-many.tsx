"use client";

import {
  WorkspaceSwitcher,
  WorkspaceSwitcherAction,
  WorkspaceSwitcherContent,
  WorkspaceSwitcherTrigger,
} from "glowyx-ui";

const places = [
  "Ashford",
  "Birch Hill",
  "Copper Bay",
  "Dunmore",
  "Elm Green",
  "Fairport",
  "Grange",
  "Holm",
];
const houses = ["Library", "Museum", "Pool", "Theatre", "Town Hall"];

// Forty houses, and the search finds them by the second line too.
const all = places.flatMap((place) =>
  houses.map((house) => ({ id: `${place}-${house}`, name: `${place} ${house}`, detail: place })),
);

export default function WorkspaceSwitcherMany() {
  return (
    <div className="w-full max-w-72">
      <WorkspaceSwitcher
        items={all}
        defaultValue="Dunmore-Museum"
        labels={{
          trigger: "House",
          search: "Find a house",
          empty: "No house has this name.",
          results: (count) => (count === 1 ? "1 house" : `${count} houses`),
        }}
      >
        <WorkspaceSwitcherTrigger size="lg" />
        <WorkspaceSwitcherContent>
          <WorkspaceSwitcherAction>Add a house</WorkspaceSwitcherAction>
        </WorkspaceSwitcherContent>
      </WorkspaceSwitcher>
    </div>
  );
}
