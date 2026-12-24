/**
 * What the variables of the theme and of the text styles are for. For those that packages/ui/src/tokens
 * describes the words stand there, and these aren't read.
 */

/** Without its dashes. */
export const themeWords: Readonly<Record<string, string>> = {
  background: "The page itself.",
  foreground: "Text and icons on the page.",
  card: "Cards and other boxes that lie on the page.",
  "card-foreground": "Text on a card.",
  popover: "Menus, lists and whatever else opens over the page.",
  "popover-foreground": "Text in what opens over the page.",
  primary: "The main colour: the button that matters, links, and what is chosen.",
  "primary-foreground": "Text on the main colour.",
  secondary: "The second button, and other fills that are quiet but meant to be seen.",
  "secondary-foreground": "Text on the second button.",
  muted: "The quietest fill: tracks, table heads, a row under the pointer.",
  "muted-foreground": "Text that may stand back: hints, captions, placeholders.",
  accent: "A tint of a second colour, for what may catch the eye.",
  "accent-foreground": "Text on the tint.",
  destructive: "What deletes or went wrong, as a fill, a line and a word.",
  "destructive-foreground": "Text on a button that deletes.",
  border: "Lines that divide and frame, and carry no meaning by themselves.",
  input: "The edge of a field, a checkbox or a switch: it has to be seen to be found.",
  ring: "The ring round what has the keyboard's focus.",
  success: "Something went well.",
  "success-foreground": "Text on the colour of success.",
  warning: "Something needs a look before it goes wrong.",
  "warning-foreground": "Text on the colour of a warning.",
  info: "Something is worth knowing.",
  "info-foreground": "Text on the colour of information.",
  "glow-1": "The first light of the effects, close to the main colour.",
  "glow-2": "The second light of the effects, warm beside the first.",
  "glow-3": "The third light of the effects, the brightest.",
  "chart-1": "The first series of a chart.",
  "chart-2": "The second series of a chart.",
  "chart-3": "The third series of a chart.",
  "chart-4": "The fourth series of a chart.",
  "chart-5": "The fifth series of a chart.",
  overlay: "What covers the page behind a dialog.",
  "popup-shadow": "The shadow of dialogs, menus and other popups.",
  radius:
    "The corners of a card. Every other corner is worked out from it; 0 makes them all square.",
};

const kinds: Readonly<Record<string, string>> = {
  display: "display text",
  title: "titles",
  lead: "the sentence under a title",
  body: "body text",
  label: "labels",
  caption: "captions",
  eyebrow: "the small line over a title",
  code: "code",
};
const sizes: Readonly<Record<string, string>> = {
  xs: "very small",
  sm: "small",
  md: "middle-sized",
  lg: "large",
  xl: "extra large",
};
const traits: Readonly<Record<string, string>> = {
  size: "Size",
  line: "Line height",
  spacing: "Letter spacing",
  weight: "Weight",
};

/** "display-lg" as "large display text". */
export function styleWords(style: string): string {
  const [kind = "", size = ""] = style.split("-");
  return [sizes[size], kinds[kind] ?? style.replaceAll("-", " ")].filter(Boolean).join(" ");
}

/** "body-sm-size" as "Size of small body text." */
export function textWords(name: string): string {
  const at = name.lastIndexOf("-");
  const trait = traits[name.slice(at + 1)];
  return trait ? `${trait} of ${styleWords(name.slice(0, at))}.` : "";
}
