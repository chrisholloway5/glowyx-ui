"use client";

import { type ReactionItem, Reactions } from "glowyx-ui";
import { useState } from "react";

const start: ReactionItem[] = [
  { id: "like", count: 1204 },
  { id: "thanks", count: 312, mine: true },
  { id: "laugh", count: 45 },
];

export default function ReactionsSingle() {
  const [items, setItems] = useState(start);

  /** What your server would do: one reaction for each person. */
  const react = (id: string, mine: boolean) => {
    const rest = items.map((item) =>
      item.mine ? { ...item, mine: false, count: item.count - 1 } : item,
    );
    if (!mine) setItems(rest);
    else if (rest.some((item) => item.id === id)) {
      setItems(
        rest.map((item) =>
          item.id === id ? { ...item, mine: true, count: item.count + 1 } : item,
        ),
      );
    } else setItems([...rest, { id, count: 1, mine: true }]);
  };

  return (
    <Reactions label="Reactions to the post" single items={items} onToggle={react} locale="en-GB" />
  );
}
