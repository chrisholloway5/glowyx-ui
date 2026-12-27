"use client";

import {
  type MediaAsset,
  type MediaFolder,
  MediaPickerBrowser,
  type MediaUploadTask,
  SamplePicture,
  type SampleScene,
} from "glowyx-ui";

const folders: MediaFolder[] = [
  { id: "places", name: "Places", count: 4 },
  { id: "food", name: "Food", count: 2 },
  { id: "papers", name: "Papers", count: 2 },
];

const picture = (scene: SampleScene, folder: string, bytes: number): MediaAsset => ({
  id: scene,
  name: `${scene}.jpg`,
  src: `/photos/${scene}.jpg`,
  folder,
  bytes,
  width: 1200,
  height: 800,
});

const assets: MediaAsset[] = [
  picture("harbour", "places", 412_000),
  picture("hills", "places", 388_000),
  picture("street", "places", 505_000),
  { ...picture("stage", "places", 18_400_000), name: "opening-night.mp4", duration: 94 },
  picture("dish", "food", 276_000),
  picture("table", "food", 301_000),
  { id: "menu", name: "summer-menu.pdf", src: "/papers/menu.pdf", folder: "papers", bytes: 96_000 },
  {
    id: "prices",
    name: "prices.xlsx",
    src: "/papers/prices.xlsx",
    folder: "papers",
    bytes: 41_000,
  },
];

const scenes = new Set(assets.filter(({ width }) => width).map(({ id }) => id));

// With pictures at real addresses you need no such function.
const renderPicture = ({ id }: MediaAsset) =>
  scenes.has(id) ? (
    <SamplePicture scene={id as SampleScene} label="" className="size-full" />
  ) : undefined;

/** Stands in for your server. */
async function upload({ file, signal, onProgress }: MediaUploadTask): Promise<MediaAsset> {
  for (let percent = 0; percent < 100; percent += 10) {
    onProgress(percent);
    await new Promise((next) => setTimeout(next, 150));
    signal.throwIfAborted();
  }
  return {
    id: crypto.randomUUID(),
    name: file.name,
    type: file.type,
    bytes: file.size,
    src: URL.createObjectURL(file),
  };
}

export default function MediaPickerPage() {
  return (
    <MediaPickerBrowser
      multiple
      assets={assets}
      folders={folders}
      defaultValue={["dish"]}
      onUpload={upload}
      maxSize={20_000_000}
      renderPicture={renderPicture}
      className="rounded-xl border p-4"
    />
  );
}
