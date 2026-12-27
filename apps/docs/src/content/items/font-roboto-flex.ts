import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-roboto-flex",
  title: "Roboto Flex",
  description: "Roboto with thirteen axes, down to the height of single parts of its letters.",
  category: "typography",
  keywords: ["roboto", "variable font", "optical size", "parametric"],
  font: {
    family: "Roboto Flex",
    import: "Roboto_Flex",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/roboto-flex",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Roboto+Flex",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "GRAD",
        min: -200,
        max: 150,
        default: 0,
      },
      {
        tag: "XOPQ",
        min: 27,
        max: 175,
        default: 96,
      },
      {
        tag: "XTRA",
        min: 323,
        max: 603,
        default: 468,
      },
      {
        tag: "YOPQ",
        min: 25,
        max: 135,
        default: 79,
      },
      {
        tag: "YTAS",
        min: 649,
        max: 854,
        default: 750,
      },
      {
        tag: "YTDE",
        min: -305,
        max: -98,
        default: -203,
      },
      {
        tag: "YTFI",
        min: 560,
        max: 788,
        default: 738,
      },
      {
        tag: "YTLC",
        min: 416,
        max: 570,
        default: 514,
      },
      {
        tag: "YTUC",
        min: 528,
        max: 760,
        default: 712,
      },
      {
        tag: "opsz",
        min: 8,
        max: 144,
        default: 14,
      },
      {
        tag: "slnt",
        min: -10,
        max: 0,
        default: 0,
      },
      {
        tag: "wdth",
        min: 25,
        max: 151,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 1000,
        default: 400,
      },
    ],
    axesCss: "full.css",
    latinKb: 33,
    suits: "layouts that tune width, weight and height exactly",
    goesWith: [
      {
        font: "font-roboto-mono",
        for: "code",
      },
      {
        font: "font-literata",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2017 The Roboto Flex Project Authors (https://github.com/TypeNetwork/Roboto-Flex)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/robotoflex/OFL.txt",
  },
} as const satisfies Item;
