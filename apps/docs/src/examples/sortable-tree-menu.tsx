"use client";

import { SortableTree } from "glowyx-ui";
import { useState } from "react";

const start = [
  { id: "home", label: "Home" },
  {
    id: "about",
    label: "About us",
    children: [
      { id: "team", label: "Team" },
      { id: "history", label: "History" },
    ],
  },
  { id: "rooms", label: "Rooms", children: [{ id: "prices", label: "Prices" }] },
  { id: "contact", label: "Contact" },
];

export default function SortableTreeMenu() {
  const [pages, setPages] = useState(start);
  return (
    <SortableTree
      label="Menu of the website"
      value={pages}
      onValueChange={setPages}
      maxDepth={2}
      className="max-w-sm"
    />
  );
}
