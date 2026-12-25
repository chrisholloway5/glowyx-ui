import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-galada",
  title: "Galada",
  description: "The brush script Lobster, continued in Bengali letters.",
  category: "typography",
  keywords: ["bengali font", "bangla", "lobster", "script", "one weight"],
  notes: [noBold],
  font: {
    family: "Galada",
    import: "Galada",
    variable: "--font-bengali",
    fallback: "cursive",
    selector:
      '[lang|="bn"], [lang|="as"], [lang|="bn"] :is(h1, h2, h3, h4, h5, h6), [lang|="as"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/galada",
    weights: ["400"],
    subsets: ["bengali", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Galada",
  },
  about: {
    class: "display",
    scripts: ["Bengali", "Latin"],
    languages: ["bn", "as"],
    latinKb: 20,
    suits: "restaurants, films and signs in Bengali",
    goesWith: [
      {
        font: "font-hind-siliguri",
        for: "text",
      },
      {
        font: "font-lobster",
        for: "Latin and Cyrillic titles",
      },
    ],
    copyright:
      "Copyright 2015 Jeremie Hornus, Yoann Minet, Juan Bruce Copyright (c) 2010, Pablo Impallari (www.impallari.com|impallari@gmail.com). Copyright (c) 2010, 2011, Alexei Vanyashin (www.cyreal.org|a@cyreal.org), with Reserved Font Name Lobster.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/galada/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
