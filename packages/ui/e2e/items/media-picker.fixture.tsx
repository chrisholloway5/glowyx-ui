import {
  type MediaAsset,
  MediaPicker,
  MediaPickerBrowser,
  MediaPickerContent,
  MediaPickerTrigger,
  type MediaUploadTask,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const picture = (hue: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="hsl(${hue} 60% 60%)"/></svg>`)}`;
const make = (count: number): MediaAsset[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `f${index}`,
    name: `${index}-photo.jpg`,
    src: index === 1 ? "data:image/png;base64,broken" : picture(index * 29),
    width: 300,
    height: 200,
    bytes: 1000 * (index + 1),
    folder: index % 2 ? "odd" : "even",
  }));
const few = make(12);
const many = make(300);
const folders = [
  { id: "even", name: "Even", count: 6 },
  { id: "odd", name: "Odd", count: 6 },
];

/** Uploads end when the test says so, by `finish()`. */
const waiting: (() => void)[] = [];
Object.assign(window, { finish: () => waiting.shift()?.() });
const upload = ({ file }: MediaUploadTask) =>
  new Promise<MediaAsset>((resolve) => {
    waiting.push(() => resolve({ id: file.name, name: file.name, src: picture(200) }));
  });

function One() {
  const [value, setValue] = useState<string | null>("f3");
  return (
    <div>
      <MediaPicker
        assets={few}
        folders={folders}
        value={value}
        onValueChange={setValue}
        onUpload={upload}
      >
        <MediaPickerTrigger>Cover</MediaPickerTrigger>
        <MediaPickerContent />
      </MediaPicker>
      <output id="cover">{value ?? "none"}</output>
    </div>
  );
}

function Several() {
  const [value, setValue] = useState<readonly string[]>([]);
  return (
    <div>
      <MediaPicker multiple max={3} assets={many} value={value} onValueChange={setValue}>
        <MediaPickerTrigger>Photos</MediaPickerTrigger>
        <MediaPickerContent title="Photos" description="Up to three." />
      </MediaPicker>
      <output id="photos">{value.join(" ") || "none"}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("no root");
createRoot(root).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 8 }}>
    <One />
    <Several />
    <MediaPickerBrowser multiple assets={few} folders={folders} id="page" layout="list" />
  </div>,
);
