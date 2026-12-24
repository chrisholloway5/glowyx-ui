import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "file-rules",
  title: "File Rules",
  description:
    "Checks chosen files against type, size and number, and says what is wrong with each.",
  exports: ["FileProblem", "FileRules", "RefusedFile", "acceptsFile", "checkFiles"],
} as const satisfies Item;
