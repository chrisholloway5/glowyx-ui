"use client";

import { ApprovalChain, type ApprovalStep } from "glowyx-ui";
import { useState } from "react";

const start: ApprovalStep[] = [
  {
    id: "team",
    title: "Team lead",
    need: "all",
    people: [{ id: "mara", name: "Mara Holt", state: "yes", at: "2026-05-02T09:12:00Z" }],
  },
  {
    id: "finance",
    title: "Finance",
    need: "one",
    due: "2027-05-08",
    people: [
      { id: "ben", name: "Ben Okoro", role: "Controller", state: "waiting" },
      { id: "cleo", name: "Cleo Nand", role: "Accounts", state: "waiting" },
    ],
  },
  {
    id: "board",
    title: "Board",
    need: 2,
    people: [
      { id: "dov", name: "Dov Harel", state: "waiting" },
      { id: "eli", name: "Eli Brandt", state: "waiting" },
      { id: "fay", name: "Fay Lund", state: "waiting" },
    ],
  },
];

export default function ApprovalChainBasic() {
  const [steps, setSteps] = useState(start);
  return (
    <ApprovalChain
      className="max-w-lg"
      steps={steps}
      self="ben"
      locale="en-US"
      onRemind={() => Promise.resolve()}
      onDecide={(decision, { note, step }) => {
        setSteps((all) =>
          all.map((each) =>
            each.id === step.id
              ? {
                  ...each,
                  people: each.people.map((person) =>
                    person.id === "ben"
                      ? { ...person, state: decision, note, at: new Date() }
                      : person,
                  ),
                }
              : each,
          ),
        );
      }}
    />
  );
}
