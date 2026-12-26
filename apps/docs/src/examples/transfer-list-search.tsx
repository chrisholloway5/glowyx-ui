"use client";

import { TransferList } from "glowyx-ui";

const people = [
  { value: "amina", label: "Amina Yusuf", description: "Design, Lagos" },
  { value: "bram", label: "Bram de Wit", description: "Engineering, Utrecht" },
  { value: "chloe", label: "Chloé Martin", description: "Support, Lyon" },
  { value: "daniel", label: "Daniel Okoro", description: "Engineering, Lagos" },
  { value: "elif", label: "Elif Kaya", description: "Product, İzmir" },
  { value: "hana", label: "Hana Sato", description: "Design, Osaka" },
  { value: "jonas", label: "Jonas Berg", description: "Support, Malmö" },
  { value: "lucia", label: "Lucía Romero", description: "Product, Sevilla" },
];

export default function PeopleOfATeam() {
  return (
    <TransferList
      aria-label="People in the team"
      items={people}
      titles={["Everyone", "In the team"]}
      defaultValue={["bram"]}
      searchable
      max={4}
      height="19rem"
      className="max-w-2xl"
      labels={{
        empty: (side) => (side === "start" ? "Everyone is in the team" : "Nobody yet"),
        max: (max) => `A team has at most ${max} people.`,
      }}
    />
  );
}
