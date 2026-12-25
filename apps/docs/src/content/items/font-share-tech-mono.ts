import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-share-tech-mono",
  title: "Share Tech Mono",
  description: "A squared, narrow technical face in one weight, for readouts and labels.",
  category: "typography",
  keywords: ["technical", "readout", "cyberpunk", "one weight"],
  notes: [noBold],
  font: {
    family: "Share Tech Mono",
    import: "Share_Tech_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/share-tech-mono",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Share+Tech+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    latinKb: 13,
    suits: "readouts, game menus and small labels",
    goesWith: [
      {
        font: "font-exo-2",
        for: "headings",
      },
      {
        font: "font-saira",
        for: "headings",
      },
    ],
    copyright:
      "Copyright (c) 2012, Carrois Type Design, Ralph du Carrois (post@carrois.com www.carrois.com), with Reserved Font Name 'Share'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sharetechmono/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
