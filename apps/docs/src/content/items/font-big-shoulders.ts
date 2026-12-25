import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-big-shoulders",
  title: "Big Shoulders",
  description:
    "Tall, condensed letters drawn for the city of Chicago, for events and large figures.",
  category: "typography",
  keywords: ["chicago", "condensed", "event", "music", "large numbers"],
  font: {
    family: "Big Shoulders",
    import: "Big_Shoulders",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/big-shoulders",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Big+Shoulders",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 10,
        max: 72,
        default: 14,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    latinKb: 37,
    suits: "events, music and large figures",
    goesWith: [
      {
        font: "font-public-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bigshoulders/OFL.txt",
  },
} as const satisfies Item;
