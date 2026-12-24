/** What the text styles are called on the page of their variables. */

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

/** "display-lg" as "large display text". */
export function styleWords(style: string): string {
  const [kind = "", size = ""] = style.split("-");
  return [sizes[size], kinds[kind] ?? style.replaceAll("-", " ")].filter(Boolean).join(" ");
}
