export interface TokenUse {
  /** What it colours. */
  use: string;
  /** Without the dashes: "card-foreground". */
  names: readonly string[];
}

/** Every colour of the theme by what it is for, as Theming by hand lists them. */
export const tokenGroups: readonly { title: string; tokens: readonly TokenUse[] }[] = [
  {
    title: "Page and surfaces",
    tokens: [
      { use: "The page and its text", names: ["background", "foreground"] },
      { use: "Card, and the dashboard's panels", names: ["card", "card-foreground"] },
      {
        use: "Menus, popovers, dialogs and toasts",
        names: ["popover", "popover-foreground"],
      },
      { use: "The veil behind a dialog", names: ["overlay"] },
      { use: "Quiet fills, and secondary text", names: ["muted", "muted-foreground"] },
    ],
  },
  {
    title: "Actions",
    tokens: [
      { use: "The main button, and links", names: ["primary", "primary-foreground"] },
      { use: "The quieter button", names: ["secondary", "secondary-foreground"] },
      { use: "The item under the pointer or selected", names: ["accent", "accent-foreground"] },
      { use: "Deleting, and errors", names: ["destructive", "destructive-foreground"] },
    ],
  },
  {
    title: "Status",
    tokens: [
      { use: "It worked", names: ["success", "success-foreground"] },
      { use: "Look before you go on", names: ["warning", "warning-foreground"] },
      { use: "Worth knowing", names: ["info", "info-foreground"] },
    ],
  },
  {
    title: "Lines",
    tokens: [
      { use: "Edges that divide", names: ["border"] },
      { use: "Edges of controls: 3:1 or more against the page", names: ["input"] },
      { use: "The focus ring", names: ["ring"] },
    ],
  },
  {
    title: "Effects and charts",
    tokens: [
      { use: "The colours of every effect", names: ["glow-1", "glow-2", "glow-3"] },
      {
        use: "A chart's series, in order",
        names: ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
      },
    ],
  },
];
