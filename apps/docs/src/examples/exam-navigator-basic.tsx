"use client";

import { ExamNavigator, type ExamNavigatorItem } from "glowyx-ui";
import { useState } from "react";

const start: ExamNavigatorItem[] = Array.from({ length: 20 }, (_, index) => ({
  id: `q${index + 1}`,
  status: index < 11 && index !== 4 ? "answered" : "open",
  flagged: index === 4 || index === 8,
}));

export default function ExamNavigatorBasic() {
  const [items, setItems] = useState(start);
  return (
    <ExamNavigator
      className="max-w-sm"
      items={items}
      defaultValue="q12"
      onFlagChange={(id, flagged) =>
        setItems(items.map((item) => (item.id === id ? { ...item, flagged } : item)))
      }
    />
  );
}
