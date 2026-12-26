import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-publication",
  category: "website-templates",
  family: "site-headers-special",
  title: "Publication Header",
  description: "The name large at first, then the sections, and a slim bar once the name has gone.",
  keywords: ["masthead", "nameplate", "magazine header", "newspaper", "blog header", "sections"],
  stage: true,
  makeItYours: [
    {
      text: "Name, motto, sections and the two notes beside the name stand in `site-header-publication-data.tsx`. The name fills the width it has, whatever its length. For lettering of your own, pass an `svg` as `lettering`.",
    },
    {
      text: "Pass `date` from the server or the build, as the paper's day and not the reader's: `date={null}` leaves it out.",
    },
    {
      text: "On the first page `isFront` makes the name the `h1`. To mark the section people are in, pass the address as `path`.",
    },
    {
      text: "Over an article, pass its id and title. The slim bar is there from the start, shows the title once the article's own has gone, and has a line for how far one has read.",
      code: '<SiteHeaderPublication article={{ id: "ferry", title: "The ferry will stop here again" }} />',
    },
    {
      text: "On every other page, such as a subject's or the archive, `slim` gives the same bar without the title and the line.",
    },
    {
      text: "While something is going on, `breaking` puts one line with a link above everything.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the links once: the bar that is out of sight has none." },
    { keys: "Escape", action: "Closes the menu or More, and goes back to its button." },
  ],
  accessibility:
    "The name is the link to the first page, and a heading only there. The large piece and the slim bar are two elements, and the one out of sight is hidden from Tab and from screen readers too. The page keeps its height while people scroll. Give your page a skip link before this header.",
  motion:
    "The slim bar and the article's title fade in, in 150 ms. With reduced motion they are there at once.",
} as const satisfies Item;
