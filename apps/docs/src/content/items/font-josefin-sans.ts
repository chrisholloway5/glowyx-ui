import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-josefin-sans",
  title: "Josefin Sans",
  description: "A 1920s geometric sans with low small letters, for menus and invitations.",
  category: "typography",
  keywords: ["art deco", "vintage", "menu", "invitation", "geometric sans"],
  font: {
    family: "Josefin Sans",
    import: "Josefin_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/josefin-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Josefin+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 29,
    suits: "menus, invitations and small shops",
    goesWith: [
      {
        font: "font-lato",
        for: "body text",
      },
    ],
    copyright:
      'Copyright 2010 The Josefin Sans Project Authors (https://github.com/ThomasJockin/JosefinSansFont-master), with Reserved Font Name "Josefin Sans".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/josefinsans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
