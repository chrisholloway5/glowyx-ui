import { ImagePlaceholder } from "glowyx-ui";

const kinds = [
  { kind: "image", caption: "Image" },
  { kind: "person", caption: "Person" },
  { kind: "product", caption: "Product" },
  { kind: "video", caption: "Video" },
  { kind: "audio", caption: "Audio" },
  { kind: "file", caption: "File" },
  { kind: "map", caption: "Map" },
] as const;

export default function ImagePlaceholderKinds() {
  return (
    <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
      {kinds.map(({ kind, caption }) => (
        <ImagePlaceholder key={kind} kind={kind} ratio="square">
          {caption}
        </ImagePlaceholder>
      ))}
    </div>
  );
}
