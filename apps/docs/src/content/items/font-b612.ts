import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-b612",
  title: "B612",
  description: "Airbus's cockpit sans, drawn to be read at a glance on poor screens.",
  category: "typography",
  keywords: ["airbus", "cockpit", "aviation", "legibility", "instruments"],
  font: {
    family: "B612",
    import: "B612",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/b612",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/B612",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    italic: true,
    latinKb: 21,
    suits: "instrument panels, control rooms and status screens",
    goesWith: [
      {
        font: "font-roboto-mono",
        for: "code",
      },
      {
        font: "font-ibm-plex-sans",
        for: "long texts",
      },
    ],
    copyright: "Copyright 2012 The B612 Project Authors (https://github.com/polarsys/b612)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/b612/OFL.txt",
  },
} as const satisfies Item;
