"use client";

import {
  type MediaAsset,
  type MediaKind,
  MediaPicker,
  MediaPickerContent,
  MediaPickerTrigger,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const PAGE = 24;
const words = ["harbour", "hills", "street", "table", "room", "workshop"];
const endings = { image: "jpg", video: "mp4", audio: "mp3", file: "pdf" };
const kinds: MediaKind[] = ["video", "audio", "file"];

const library: MediaAsset[] = Array.from({ length: 160 }, (_, index) => {
  const kind = kinds[index % kinds.length] ?? "file";
  const name = `${words[index % words.length]}-${index + 1}.${endings[kind]}`;
  return {
    id: `asset-${index + 1}`,
    name,
    kind,
    src: `/media/${name}`,
    bytes: 90_000 + index * 7_000,
  };
});

/** Stands in for your server. */
async function search(query: string, kind: MediaKind | "all", from: number) {
  await new Promise((done) => setTimeout(done, 500));
  const found = library.filter(
    (asset) => asset.name.includes(query.toLowerCase()) && (kind === "all" || asset.kind === kind),
  );
  return { assets: found.slice(from, from + PAGE), total: found.length };
}

export default function MediaPickerServer() {
  const [value, setValue] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<MediaKind | "all">("all");
  const [result, setResult] = useState<{ key: string; assets: MediaAsset[]; total: number }>();
  const key = `${kind} ${query}`;

  useEffect(() => {
    let isStale = false;
    search(query, kind, 0).then((found) => {
      if (!isStale) setResult({ key: `${kind} ${query}`, ...found });
    });
    return () => {
      isStale = true;
    };
  }, [query, kind]);

  const { assets = [], total = 0 } = result ?? {};
  const loadMore = async ({ signal }: { signal: AbortSignal }) => {
    const next = await search(query, kind, assets.length);
    if (signal.aborted) return;
    setResult((last) =>
      last?.key === key ? { ...last, assets: [...last.assets, ...next.assets] } : last,
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <MediaPicker
        mode="server"
        kinds={kinds}
        assets={assets}
        total={total}
        loading={result?.key !== key}
        hasMore={assets.length < total}
        onLoadMore={loadMore}
        query={query}
        onQueryChange={setQuery}
        kind={kind}
        onKindChange={setKind}
        layout="list"
        value={value}
        onValueChange={(id, files) => {
          setValue(id);
          setName(files[0]?.name ?? "");
        }}
      >
        <MediaPickerTrigger>Attach a file</MediaPickerTrigger>
        <MediaPickerContent title="Files on the server" />
      </MediaPicker>
      <span className="text-muted-foreground text-sm">{name || "Nothing attached"}</span>
    </div>
  );
}
