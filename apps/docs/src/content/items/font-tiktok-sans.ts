import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-tiktok-sans",
  title: "TikTok Sans",
  description: "A lively sans drawn for captions over video, with axes for width and slant.",
  category: "typography",
  keywords: ["captions", "video", "subtitles", "social media"],
  font: {
    family: "TikTok Sans",
    import: "TikTok_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/tiktok-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/TikTok+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 12,
        max: 36,
        default: 14,
      },
      {
        tag: "slnt",
        min: -6,
        max: 0,
        default: 0,
      },
      {
        tag: "wdth",
        min: 75,
        max: 150,
        default: 100,
      },
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "standard.css",
    latinKb: 42,
    suits: "captions, subtitles and social posts",
    goesWith: [
      {
        font: "font-roboto-mono",
        for: "figures",
      },
      {
        font: "font-inter",
        for: "long texts",
      },
    ],
    copyright: "Copyright 2024 TikTok Inc. (https://github.com/tiktok/TikTokSans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tiktoksans/OFL.txt",
  },
} as const satisfies Item;
