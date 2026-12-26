import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "cv-page",
  title: "CV Page",
  description:
    "One person's working life on a page that reads in a minute and prints on two sheets.",
  category: "website-templates",
  family: "landing-people",
  keywords: [
    "resume",
    "curriculum vitae",
    "job application",
    "work history",
    "printable resume",
    "online cv",
    "vcard",
  ],
  makeItYours: [
    {
      text: "Your posts, skills and papers stand in `cv-page-data.tsx`. Write months, and the page works out how long each post lasted. A post without `to` goes on, and a time without a post has a line of its own:",
      code: 'export const posts = [\n  { from: "2021-03", role: "Workshop manager", firm: "A maker of stairs", results: ["…"] },\n  { from: "2020-03", to: "2021-02", gap: "At home with my father, who was ill." },\n];',
    },
    {
      text: "Telephone and address stand in `cv-page-private.ts`. They are printed and are in the contact file, but not in the page's HTML, where robots collect them. The script of the page holds them, so somebody who looks for them there finds them. Leave them empty if that is too much, or set `showPrivate` to show them to everybody.",
    },
    {
      text: "The first four posts are told in full, and older ones get a line each. `full={6}` tells six of them.",
    },
    {
      text: "`portrait` puts a small square picture beside the name. There is none by default: in many countries an application is better without one.",
    },
    {
      text: "Skills have an example in place of a bar or a percentage. Two or three words for a skill and one line on where you used it are enough.",
    },
  ],
  accessibility:
    "A section named by the person's name, which is the page's h1. Each part is an h2, and each post an h3 with its role and employer. Years are `time` elements that hold the month. The order in the page is the order on a phone at every width, so a screen reader and a program that reads applications get the posts before the rest. The two buttons aren't printed. On paper the text is black, from a dark page too, and no heading stands alone at the end of a sheet; that was tested in Chromium only.",
} as const satisfies Item;
