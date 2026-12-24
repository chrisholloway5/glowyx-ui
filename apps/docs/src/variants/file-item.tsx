import { FileItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type fileItem from "../content/items/file-item.ts";

const picture =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"%3E%3Cpath fill="%23c9d4f5" d="M0 0h160v120H0z"/%3E%3Ccircle cx="118" cy="34" r="14" fill="%23fbe3a4"/%3E%3Cpath fill="%238ea3e0" d="m0 92 44-42 34 30 26-20 56 44v16H0z"/%3E%3Cpath fill="%235a6fbd" d="m0 108 40-18 48 14 72-20v36H0z"/%3E%3C/svg%3E';

export default function FileItemVariant({
  layout,
  size,
  state,
  media,
  variant,
}: CombinationOf<typeof fileItem>) {
  return (
    <FileItem
      name={media === "picture" ? "Terrace.jpg" : "Lease.pdf"}
      bytes={248_000}
      locale="en-US"
      src={media === "picture" ? picture : undefined}
      progress={60}
      error="Too large"
      className={layout === "row" ? "w-52" : undefined}
      {...{ layout, size, state, variant }}
    />
  );
}
