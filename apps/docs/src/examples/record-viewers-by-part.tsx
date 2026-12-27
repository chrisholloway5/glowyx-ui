"use client";

import { RecordViewers, RecordViewersHere, type Viewer } from "glowyx-ui";

const viewers: Viewer[] = [
  { id: "ana", name: "Ana Silva", doing: "writing", part: "address" },
  { id: "ben", name: "Ben Okafor", doing: "reading", part: "prices" },
];

const parts = { address: "Address", prices: "Prices" };

export default function RecordViewersByPart() {
  return (
    <RecordViewers
      viewers={viewers}
      parts={parts}
      onGoTo={(part) => document.getElementById(`record-part-${part}`)?.focus()}
      className="w-full"
    >
      {Object.entries(parts).map(([id, name]) => (
        <section
          key={id}
          id={`record-part-${id}`}
          tabIndex={-1}
          className="flex items-center gap-2"
        >
          <h3 className="m-0 font-medium text-base">{name}</h3>
          <RecordViewersHere part={id} />
        </section>
      ))}
    </RecordViewers>
  );
}
