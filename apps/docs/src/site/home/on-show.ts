/** What the order form is made of. For server files and tests: it reads the list of all pieces. */
import { isDrawn, itemHref } from "../../content/kinds.ts";
import { items } from "../../lists/items.ts";

const titles = [
  "Card",
  "Form",
  "Badge",
  "Label",
  "Number Field",
  "Separator",
  "Radio Group",
  "Switch",
  "Count Up",
  "Button",
  "Spinner",
  "Click Burst",
  "Border Beam",
  "Toast",
  "Line Chart",
  "Progress",
];

/** The components of the order form, in the order in which one meets them, with their pages. */
export const onShow: readonly { title: string; href: string }[] = titles.map((title) => {
  const item = items.filter(isDrawn).find((known) => known.title === title);
  if (!item) throw new Error(`"${title}" on the front page is not a component`);
  return { title, href: itemHref(item) };
});

const words = [
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
  "Twenty",
];

/** 16 as "Sixteen". From 12 to 20: a longer list stops the build, and not the reader. */
export function numberWord(count: number): string {
  const word = words[count - 12];
  if (!word) throw new Error(`No word for ${count}: add it to numberWord in on-show.ts`);
  return word;
}
