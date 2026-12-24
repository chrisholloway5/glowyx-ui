// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** Every variable that an app or a theme may set, as CSS and React's `style` take it. */
export const tokenNames = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--destructive-foreground",
  "--border",
  "--input",
  "--ring",
  "--success",
  "--success-foreground",
  "--warning",
  "--warning-foreground",
  "--info",
  "--info-foreground",
  "--glow-1",
  "--glow-2",
  "--glow-3",
  "--chart-1",
  "--chart-2",
  "--chart-3",
  "--chart-4",
  "--chart-5",
  "--overlay",
  "--popup-shadow",
  "--radius",
] as const;

/** The name of a variable, with its dashes: "--primary". */
export type TokenName = (typeof tokenNames)[number];

/** Two colours of a theme that are seen on one another. */
export interface ThemePair {
  /** The colour of the text, the line or the shape. */
  text: TokenName;
  /** What it is seen on. */
  surface: TokenName;
  /** `text` needs a contrast of 4.5, an `edge` 3. */
  use: "text" | "edge";
}

/** Every pair that has to stand out in a theme, and in each of its modes. */
export const themePairs: readonly ThemePair[] = [
  { text: "--foreground", surface: "--background", use: "text" },
  { text: "--foreground", surface: "--muted", use: "text" },
  { text: "--card-foreground", surface: "--card", use: "text" },
  { text: "--popover-foreground", surface: "--popover", use: "text" },
  { text: "--popover-foreground", surface: "--muted", use: "text" },
  { text: "--primary", surface: "--background", use: "text" },
  { text: "--primary", surface: "--card", use: "text" },
  { text: "--primary", surface: "--popover", use: "text" },
  { text: "--primary-foreground", surface: "--primary", use: "text" },
  { text: "--secondary-foreground", surface: "--secondary", use: "text" },
  { text: "--muted-foreground", surface: "--background", use: "text" },
  { text: "--muted-foreground", surface: "--card", use: "text" },
  { text: "--muted-foreground", surface: "--popover", use: "text" },
  { text: "--muted-foreground", surface: "--muted", use: "text" },
  { text: "--accent-foreground", surface: "--accent", use: "text" },
  { text: "--destructive", surface: "--background", use: "text" },
  { text: "--destructive", surface: "--card", use: "text" },
  { text: "--destructive", surface: "--popover", use: "text" },
  { text: "--destructive", surface: "--muted", use: "text" },
  { text: "--destructive-foreground", surface: "--destructive", use: "text" },
  { text: "--success-foreground", surface: "--success", use: "text" },
  { text: "--warning-foreground", surface: "--warning", use: "text" },
  { text: "--info-foreground", surface: "--info", use: "text" },
  { text: "--primary", surface: "--background", use: "edge" },
  { text: "--primary", surface: "--card", use: "edge" },
  { text: "--primary", surface: "--popover", use: "edge" },
  { text: "--primary", surface: "--muted", use: "edge" },
  { text: "--destructive", surface: "--background", use: "edge" },
  { text: "--destructive", surface: "--card", use: "edge" },
  { text: "--destructive", surface: "--popover", use: "edge" },
  { text: "--input", surface: "--background", use: "edge" },
  { text: "--input", surface: "--card", use: "edge" },
  { text: "--input", surface: "--popover", use: "edge" },
  { text: "--ring", surface: "--background", use: "edge" },
  { text: "--ring", surface: "--card", use: "edge" },
  { text: "--ring", surface: "--popover", use: "edge" },
  { text: "--ring", surface: "--muted", use: "edge" },
  { text: "--chart-1", surface: "--background", use: "edge" },
  { text: "--chart-1", surface: "--card", use: "edge" },
  { text: "--chart-1", surface: "--popover", use: "edge" },
  { text: "--chart-2", surface: "--background", use: "edge" },
  { text: "--chart-2", surface: "--card", use: "edge" },
  { text: "--chart-2", surface: "--popover", use: "edge" },
  { text: "--chart-3", surface: "--background", use: "edge" },
  { text: "--chart-3", surface: "--card", use: "edge" },
  { text: "--chart-3", surface: "--popover", use: "edge" },
  { text: "--chart-4", surface: "--background", use: "edge" },
  { text: "--chart-4", surface: "--card", use: "edge" },
  { text: "--chart-4", surface: "--popover", use: "edge" },
  { text: "--chart-5", surface: "--background", use: "edge" },
  { text: "--chart-5", surface: "--card", use: "edge" },
  { text: "--chart-5", surface: "--popover", use: "edge" },
];
