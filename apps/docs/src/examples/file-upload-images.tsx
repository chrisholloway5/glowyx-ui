import {
  FileUpload,
  FileUploadClear,
  FileUploadDropzone,
  FileUploadList,
  type UploadFile,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: preview: "/photos/terrace-small.jpg". */
const draw = (sky: string, hill: string, meadow: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><path fill="${sky}" d="M0 0h160v120H0z"/><circle cx="116" cy="34" r="13" fill="#fff" opacity=".8"/><path fill="${hill}" d="m0 90 46-40 32 28 28-20 54 42v20H0z"/><path fill="${meadow}" d="m0 106 42-16 46 12 72-18v36H0z"/></svg>`,
  )}`;

/** What is on the server already. */
const photos: UploadFile[] = [
  {
    id: "photo-1",
    name: "Terrace.jpg",
    size: 1_840_000,
    preview: draw("#c9d4f5", "#8ea3e0", "#5a6fbd"),
  },
  {
    id: "photo-2",
    name: "View to the south.jpg",
    size: 2_310_000,
    preview: draw("#f6dcc6", "#dd9f80", "#a8644f"),
  },
];

export default function FileUploadImages() {
  return (
    <FileUpload
      aria-label="Photos of the flat"
      accept="image/*"
      maxFiles={12}
      defaultValue={photos}
      className="max-w-xl"
    >
      <FileUploadDropzone />
      <FileUploadList layout="grid" />
      <FileUploadClear className="self-end" />
    </FileUpload>
  );
}
