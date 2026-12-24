"use client";

import { SortableHandle, SortableItem, SortableList } from "glowyx-ui";
import { useState } from "react";

const pictures: Record<string, { name: string; sky: string; land: string }> = {
  harbour: { name: "Harbour", sky: "#9cc5dc", land: "#2f5a74" },
  dunes: { name: "Dunes", sky: "#f3d9b1", land: "#c08a4e" },
  forest: { name: "Forest", sky: "#cfe0cf", land: "#3f6b4d" },
  evening: { name: "Evening", sky: "#f0a889", land: "#6b3f63" },
  moor: { name: "Moor", sky: "#d8cfe4", land: "#75618d" },
  glacier: { name: "Glacier", sky: "#dcebf2", land: "#7fa9bf" },
};

export default function SortableListTiles() {
  const [album, setAlbum] = useState(Object.keys(pictures));
  return (
    <SortableList
      label="Pictures in the album"
      value={album}
      onValueChange={setAlbum}
      getItemLabel={(id) => pictures[id]?.name ?? id}
      orientation="grid"
      handle="item"
      className="max-w-md"
    >
      {(id) => (
        <SortableItem value={id}>
          <svg
            viewBox="0 0 80 60"
            aria-hidden="true"
            className="block w-full forced-color-adjust-none"
          >
            <rect width="80" height="60" fill={pictures[id]?.sky} />
            <circle cx="56" cy="20" r="7" fill="#fff" opacity="0.7" />
            <path d="M0 42 22 24l18 16 14-10 26 16v14H0z" fill={pictures[id]?.land} />
          </svg>
          <p className="px-3 py-2">{pictures[id]?.name}</p>
          <SortableHandle />
        </SortableItem>
      )}
    </SortableList>
  );
}
