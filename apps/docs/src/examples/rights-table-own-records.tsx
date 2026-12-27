"use client";

import { RightsTable } from "glowyx-ui";

const roles = [
  { id: "author", label: "Author" },
  { id: "editor", label: "Editor", above: "author" },
];
const groups = [
  {
    id: "articles",
    label: "Articles",
    rights: [
      {
        id: "change",
        label: "Change articles",
        hint: "Own only: those one wrote",
        states: ["allow", "own", "deny", "inherit"] as const,
      },
      { id: "publish", label: "Publish articles" },
      { id: "erase", label: "Erase for good", hint: "Nobody can", states: [] },
    ],
  },
];

export default function RightsTableOwnRecords() {
  return <RightsTable roles={roles} groups={groups} defaultValue={{ author: { change: "own" } }} />;
}
