"use client";

import { SeededArt, VirtualList } from "glowyx-ui";

const moods = ["Quiet", "Early", "Late", "Rainy", "Slow", "Bright", "Long"];
const places = ["kitchen", "train", "garden", "harbour", "desk", "road", "roof", "river", "attic"];

const playlists = Array.from({ length: 2000 }, (_, index) => ({
  id: index + 1,
  name: `${moods[index % moods.length]} ${places[index % places.length]}`,
  songs: 12 + ((index * 7) % 40),
}));

export default function SeededArtLongList() {
  return (
    <VirtualList
      items={playlists}
      getKey={(playlist) => playlist.id}
      estimate={64}
      label="Playlists"
      className="h-80 w-full max-w-sm rounded-lg border border-border"
    >
      {({ id, name, songs }) => (
        <div className="flex h-16 items-center gap-3 border-border border-b px-3 text-sm">
          <SeededArt
            seed={id}
            variant="rings"
            ratio="square"
            detail="low"
            className="size-10 rounded-md"
          />
          <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
          <span className="text-muted-foreground tabular-nums">{songs} songs</span>
        </div>
      )}
    </VirtualList>
  );
}
