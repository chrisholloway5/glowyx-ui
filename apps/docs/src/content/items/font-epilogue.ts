import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-epilogue",
  title: "Epilogue",
  description: "A sturdy grotesque that gets loud in its black weights.",
  category: "typography",
  keywords: ["grotesque", "headline", "agency", "editorial"],
  font: {
    family: "Epilogue",
    import: "Epilogue",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/epilogue",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Epilogue",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 35,
    suits: "agencies, magazines and headlines in heavy weights",
    goesWith: [
      {
        font: "font-newsreader",
        for: "reading",
      },
      {
        font: "font-space-mono",
        for: "labels",
      },
    ],
    copyright:
      "Copyright 2020 The Epilogue Project Authors (https://github.com/Etcetera-Type-Co/Epilogue)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/epilogue/OFL.txt",
  },
} as const satisfies Item;
