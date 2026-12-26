import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "load-web-font",
  title: "Load Web Font",
  description: "Loads a font once for the whole page, without React, and says when it is there.",
  exports: ["loadWebFont", "LoadWebFontOptions", "WebFont", "WebFontRequest", "WebFontSource"],
} as const satisfies Item;
