import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-stardos-stencil",
  title: "Stardos Stencil",
  description: "A stencilled book serif, as on tea chests and old army boxes.",
  category: "typography",
  keywords: ["stencil serif", "tea chest", "military", "vintage"],
  font: {
    family: "Stardos Stencil",
    import: "Stardos_Stencil",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/stardos-stencil",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Stardos+Stencil",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "packages, coffee and old army looks",
    goesWith: [
      {
        font: "font-courier-prime",
        for: "text",
      },
      {
        font: "font-crimson-pro",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by vernon adams (vern@newtypography.co.uk), with Reserved Font Names "Stardos" and "Stardos Stencil".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/stardosstencil/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
