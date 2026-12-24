import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-be-vietnam-pro",
  title: "Be Vietnam Pro",
  description: "A clean sans whose Vietnamese accents get as much care as its letters.",
  category: "typography",
  keywords: ["vietnamese font", "vietnam", "startup", "product site"],
  font: {
    family: "Be Vietnam Pro",
    import: "Be_Vietnam_Pro",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/be-vietnam-pro",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Be+Vietnam+Pro",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    italic: true,
    latinKb: 21,
    suits: "sites in Vietnamese and product text",
    goesWith: [
      {
        font: "font-lora",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2021 The Be Vietnam Pro Project Authors (https://github.com/bettergui/BeVietnamPro),",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bevietnampro/OFL.txt",
  },
} as const satisfies Item;
