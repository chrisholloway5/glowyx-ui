"use client";

import { Badge, useOverflowItems } from "glowyx-ui";

const topics = ["Ceramics", "Glazing", "Wood firing", "Clay from the river", "Kilns", "Tools"];

export default function UseOverflowItemsNames() {
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({ count: topics.length });
  return (
    <div className="w-full max-w-xs rounded-lg border border-border p-4">
      <p className="font-medium text-sm">The winter kiln</p>
      <ul ref={ref} aria-label="Topics" className="mt-2 flex gap-1.5 overflow-clip">
        {topics.map((topic, index) => (
          <li key={topic} ref={itemRef(index)} className="shrink-0">
            <Badge variant="secondary">{topic}</Badge>
          </li>
        ))}
        {hidden.size > 0 && (
          <li ref={moreRef} className="shrink-0">
            <Badge variant="outline">
              <span aria-hidden="true" dir="ltr">
                +{hidden.size}
              </span>
              <span className="sr-only">
                and {[...hidden].map((index) => topics[index]).join(", ")}
              </span>
            </Badge>
          </li>
        )}
      </ul>
    </div>
  );
}
