import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-loader",
  title: "useLoader",
  description: "The status region, delay and hidden text every loader shares.",
  exports: ["useLoader", "LoaderOwnProps", "loaderFill"],
} as const satisfies Item;
