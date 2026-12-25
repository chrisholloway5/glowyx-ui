import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noticia-text",
  title: "Noticia Text",
  description: "A sturdy news serif with large letters, made for reading on phones.",
  category: "typography",
  keywords: ["news app", "mobile", "newspaper", "vietnamese"],
  font: {
    family: "Noticia Text",
    import: "Noticia_Text",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/noticia-text",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noticia+Text",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    italic: true,
    latinKb: 22,
    suits: "news apps, blogs and long articles",
    goesWith: [
      {
        font: "font-libre-franklin",
        for: "headings",
      },
      {
        font: "font-public-sans",
        for: "captions",
      },
    ],
    copyright:
      'Copyright (c) 2011, JM Sole (http://jmsole.cl|info@jmsole.cl), with Reserved Font Name "Noticia Text".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/noticiatext/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
