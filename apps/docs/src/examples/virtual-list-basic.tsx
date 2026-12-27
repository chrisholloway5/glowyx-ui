"use client";

import { VirtualList } from "glowyx-ui";

const first = [
  "Ada",
  "Bruno",
  "Clara",
  "Daniel",
  "Elif",
  "Farid",
  "Greta",
  "Hugo",
  "Ines",
  "Jonas",
];
const last = ["Almeida", "Berg", "Castro", "Dvorak", "Eklund", "Fontaine", "Grant", "Holm", "Ito"];

const members = Array.from({ length: 10_000 }, (_, index) => ({
  number: index + 1,
  name: `${first[index % first.length]} ${last[(index * 7) % last.length]}`,
}));

export default function VirtualListBasic() {
  return (
    <VirtualList
      items={members}
      getKey={(member) => member.number}
      estimate={44}
      label="Members"
      className="h-80 w-full max-w-sm rounded-lg border border-border"
    >
      {(member) => (
        <div className="flex h-11 items-center gap-3 border-border border-b px-4 text-sm">
          <span className="min-w-0 flex-1 truncate">{member.name}</span>
          <span className="text-muted-foreground tabular-nums" suppressHydrationWarning>
            {member.number.toLocaleString("en-US")}
          </span>
        </div>
      )}
    </VirtualList>
  );
}
