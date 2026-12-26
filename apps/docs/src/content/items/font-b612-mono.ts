import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-b612-mono",
  title: "B612 Mono",
  description: "The fixed-width cockpit face of Airbus, for figures that must not be misread.",
  category: "typography",
  keywords: ["airbus", "cockpit", "aviation", "instruments"],
  font: {
    family: "B612 Mono",
    import: "B612_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/b612-mono",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/B612+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    italic: true,
    latinKb: 19,
    suits: "instrument readings, status codes and logs",
    goesWith: [
      {
        font: "font-b612",
        for: "text",
      },
    ],
    copyright: "Copyright 2012 The B612 Project Authors (https://github.com/polarsys/b612)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/b612mono/OFL.txt",
  },
} as const satisfies Item;
