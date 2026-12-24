import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-browser-dictation",
  title: "useBrowserDictation",
  description: "Turns speech into text with what the browser has for it.",
  exports: [
    "useBrowserDictation",
    "BrowserDictationState",
    "UseBrowserDictationOptions",
    "UseBrowserDictationReturn",
  ],
} as const satisfies Item;
