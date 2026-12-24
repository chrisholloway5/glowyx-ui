// Written by `npm run sync` from the pieces' own files. Don't edit it.

export interface TokenRow {
  name: string;
  type: "color" | "size" | "radius" | "shadow" | "time" | "ease" | "font" | "number" | "keyword";
  description: string;
  /** The default theme's, for one that changes with the mode. */
  light?: string;
  dark?: string;
  /** The default theme's, for one that doesn't. */
  value?: string;
  /** What stands in for it where it is read, for one that nobody declares until an app does. */
  derives?: string;
}

export interface TokenRows {
  /** The name of its file in packages/ui/src/tokens, or the id of a component. */
  id: string;
  title: string;
  description: string;
  tokens: readonly TokenRow[];
}

/** Every variable that an app may set, by group. */
export const tokenGroups: readonly TokenRows[] = [
  {
    id: "core",
    title: "Core",
    description:
      "The colours, the corner and the shadow of a theme. An app that has shadcn's names has most of them already.",
    tokens: [
      {
        name: "--background",
        type: "color",
        description: "The page itself.",
        light: "oklch(0.99 0.003 260)",
        dark: "oklch(0.15 0.01 265)",
      },
      {
        name: "--foreground",
        type: "color",
        description: "Text and icons on the page.",
        light: "oklch(0.18 0.02 265)",
        dark: "oklch(0.97 0.004 265)",
      },
      {
        name: "--card",
        type: "color",
        description: "Cards and other boxes that lie on the page.",
        light: "oklch(1 0 0)",
        dark: "oklch(0.19 0.012 265)",
      },
      {
        name: "--card-foreground",
        type: "color",
        description: "Text on a card.",
        light: "oklch(0.18 0.02 265)",
        dark: "oklch(0.97 0.004 265)",
      },
      {
        name: "--popover",
        type: "color",
        description: "Menus, lists and whatever else opens over the page.",
        light: "oklch(1 0 0)",
        dark: "oklch(0.21 0.012 265)",
      },
      {
        name: "--popover-foreground",
        type: "color",
        description: "Text in what opens over the page.",
        light: "oklch(0.18 0.02 265)",
        dark: "oklch(0.97 0.004 265)",
      },
      {
        name: "--primary",
        type: "color",
        description: "The main colour: the button that matters, links, and what is chosen.",
        light: "oklch(0.5 0.22 265)",
        dark: "oklch(0.7 0.16 265)",
      },
      {
        name: "--primary-foreground",
        type: "color",
        description: "Text on the main colour.",
        light: "oklch(0.99 0.004 265)",
        dark: "oklch(0.15 0.03 265)",
      },
      {
        name: "--secondary",
        type: "color",
        description: "The second button, and other fills that are quiet but meant to be seen.",
        light: "oklch(0.95 0.01 265)",
        dark: "oklch(0.28 0.012 265)",
      },
      {
        name: "--secondary-foreground",
        type: "color",
        description: "Text on the second button.",
        light: "oklch(0.18 0.02 265)",
        dark: "oklch(0.97 0.004 265)",
      },
      {
        name: "--muted",
        type: "color",
        description: "The quietest fill: tracks, table heads, a row under the pointer.",
        light: "oklch(0.955 0.006 265)",
        dark: "oklch(0.27 0.01 265)",
      },
      {
        name: "--muted-foreground",
        type: "color",
        description: "Text that may stand back: hints, captions, placeholders.",
        light: "oklch(0.47 0.02 265)",
        dark: "oklch(0.73 0.015 265)",
      },
      {
        name: "--accent",
        type: "color",
        description: "A tint of a second colour, for what may catch the eye.",
        light: "oklch(0.94 0.04 30)",
        dark: "oklch(0.3 0.06 30)",
      },
      {
        name: "--accent-foreground",
        type: "color",
        description: "Text on the tint.",
        light: "oklch(0.42 0.14 30)",
        dark: "oklch(0.91 0.05 30)",
      },
      {
        name: "--destructive",
        type: "color",
        description: "What deletes or went wrong, as a fill, a line and a word.",
        light: "oklch(0.53 0.21 27)",
        dark: "oklch(0.67 0.2 27)",
      },
      {
        name: "--destructive-foreground",
        type: "color",
        description: "Text on a button that deletes.",
        light: "oklch(0.99 0.004 27)",
        dark: "oklch(0.15 0.03 27)",
      },
      {
        name: "--border",
        type: "color",
        description: "Lines that divide and frame, and carry no meaning by themselves.",
        light: "oklch(0.9 0.008 265)",
        dark: "oklch(0.32 0.012 265)",
      },
      {
        name: "--input",
        type: "color",
        description: "The edge of a field, a checkbox or a switch: it has to be seen to be found.",
        light: "oklch(0.65 0.015 265)",
        dark: "oklch(0.52 0.015 265)",
      },
      {
        name: "--ring",
        type: "color",
        description: "The ring round what has the keyboard's focus.",
        light: "oklch(0.55 0.22 265)",
        dark: "oklch(0.7 0.16 265)",
      },
      {
        name: "--success",
        type: "color",
        description: "Something went well.",
        light: "oklch(0.5 0.13 150)",
        dark: "oklch(0.75 0.15 150)",
      },
      {
        name: "--success-foreground",
        type: "color",
        description: "Text on the colour of success.",
        light: "oklch(0.99 0.004 150)",
        dark: "oklch(0.18 0.04 150)",
      },
      {
        name: "--warning",
        type: "color",
        description: "Something needs a look before it goes wrong.",
        light: "oklch(0.84 0.16 85)",
        dark: "oklch(0.85 0.15 85)",
      },
      {
        name: "--warning-foreground",
        type: "color",
        description: "Text on the colour of a warning.",
        light: "oklch(0.26 0.05 70)",
        dark: "oklch(0.24 0.05 70)",
      },
      {
        name: "--info",
        type: "color",
        description: "Something is worth knowing.",
        light: "oklch(0.5 0.14 230)",
        dark: "oklch(0.73 0.12 230)",
      },
      {
        name: "--info-foreground",
        type: "color",
        description: "Text on the colour of information.",
        light: "oklch(0.99 0.004 230)",
        dark: "oklch(0.17 0.03 230)",
      },
      {
        name: "--glow-1",
        type: "color",
        description: "The first light of the effects, close to the main colour.",
        light: "oklch(0.58 0.22 265)",
        dark: "oklch(0.7 0.18 265)",
      },
      {
        name: "--glow-2",
        type: "color",
        description: "The second light of the effects, warm beside the first.",
        light: "oklch(0.7 0.19 30)",
        dark: "oklch(0.76 0.16 30)",
      },
      {
        name: "--glow-3",
        type: "color",
        description: "The third light of the effects, the brightest.",
        light: "oklch(0.87 0.16 95)",
        dark: "oklch(0.88 0.15 95)",
      },
      {
        name: "--chart-1",
        type: "color",
        description: "The first series of a chart.",
        light: "oklch(0.5 0.22 265)",
        dark: "oklch(0.7 0.16 265)",
      },
      {
        name: "--chart-2",
        type: "color",
        description: "The second series of a chart.",
        light: "oklch(0.59 0.17 38)",
        dark: "oklch(0.72 0.15 38)",
      },
      {
        name: "--chart-3",
        type: "color",
        description: "The third series of a chart.",
        light: "oklch(0.65 0.13 82)",
        dark: "oklch(0.87 0.14 90)",
      },
      {
        name: "--chart-4",
        type: "color",
        description: "The fourth series of a chart.",
        light: "oklch(0.6 0.09 195)",
        dark: "oklch(0.8 0.1 190)",
      },
      {
        name: "--chart-5",
        type: "color",
        description: "The fifth series of a chart.",
        light: "oklch(0.42 0.14 330)",
        dark: "oklch(0.6 0.15 330)",
      },
      {
        name: "--overlay",
        type: "color",
        description: "What covers the page behind a dialog.",
        light: "oklch(0.18 0.02 265 / 0.22)",
        dark: "oklch(0 0 0 / 0.6)",
      },
      {
        name: "--popup-shadow",
        type: "shadow",
        description: "The shadow of dialogs, menus and other popups.",
        light: "0 12px 32px oklch(0.18 0.02 265 / 0.2)",
        dark: "0 12px 32px oklch(0 0 0 / 0.5)",
      },
      {
        name: "--radius",
        type: "radius",
        description:
          "The corners of a card. Every other corner is worked out from it; 0 makes them all square.",
        value: "1rem",
      },
    ],
  },
];
