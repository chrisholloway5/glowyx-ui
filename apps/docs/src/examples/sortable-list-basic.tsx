"use client";

import { SortableHandle, SortableItem, SortableList } from "glowyx-ui";
import { useState } from "react";

const questions: Record<string, string> = {
  name: "What is your name?",
  diet: "Is there anything you don't eat?",
  arrival: "When will you arrive?",
  song: "Which song gets you on the dance floor?",
};

export default function SortableListBasic() {
  const [order, setOrder] = useState(["name", "diet", "arrival", "song"]);
  return (
    <SortableList
      label="Questions"
      value={order}
      onValueChange={setOrder}
      getItemLabel={(id) => questions[id] ?? id}
      className="max-w-sm"
    >
      {(id) => (
        <SortableItem value={id}>
          <SortableHandle />
          {questions[id]}
        </SortableItem>
      )}
    </SortableList>
  );
}
