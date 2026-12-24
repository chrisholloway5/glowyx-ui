import type { Item } from "../item.ts";

const fileKind = {
  kind: "lib",
  id: "file-kind",
  title: "File Kind",
  description: "Tells from a file's type and name what kind of file it is.",
  exports: ["fileKind", "FileKind"],
} as const satisfies Item;

export default fileKind;
