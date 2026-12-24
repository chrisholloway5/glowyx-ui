import { FileTypeIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type fileTypeIcon from "../content/items/file-type-icon.ts";

const names: Record<CombinationOf<typeof fileTypeIcon>["kind"], string> = {
  document: "letter.docx",
  sheet: "prices.xlsx",
  slides: "plan.pptx",
  pdf: "menu.pdf",
  image: "garden.jpg",
  video: "tour.mp4",
  audio: "birds.mp3",
  archive: "photos.zip",
  code: "cart.tsx",
  data: "orders.json",
  font: "title.otf",
  model: "chair.glb",
  text: "notes.txt",
  folder: "Photos",
  other: "scan.raw",
};

export default function FileTypeIconVariant({
  extension,
  ...props
}: CombinationOf<typeof fileTypeIcon>) {
  return <FileTypeIcon {...props} name={names[props.kind]} showExtension={extension === "shown"} />;
}
