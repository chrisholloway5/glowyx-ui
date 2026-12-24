import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-permanent-marker",
  title: "Permanent Marker",
  description: "Thick felt-pen letters, for a strong word on a sign or label.",
  category: "typography",
  keywords: ["handwritten", "marker", "sign", "label"],
  notes: [oneWeight],
  font: {
    family: "Permanent Marker",
    import: "Permanent_Marker",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/permanent-marker",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Permanent+Marker",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 30,
    suits: "labels, sale signs and protest posters",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010 by Font Diner, Inc. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/apache/permanentmarker/LICENSE.txt",
  },
} as const satisfies Item;
