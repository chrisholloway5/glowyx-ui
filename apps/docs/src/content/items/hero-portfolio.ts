import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "hero-portfolio",
  category: "website-templates",
  family: "heroes-editorial",
  title: "Portfolio Hero",
  description: "Somebody's own page: who, what, free from when, and the newest work in a row.",
  keywords: [
    "portfolio",
    "freelancer",
    "personal website",
    "designer",
    "photographer",
    "hero",
    "about me",
  ],
  makeItYours: [
    {
      text: "Say what you do in one sentence, as you would say it across a table: `text.title` in `hero-portfolio-data.tsx`. The lines below it are for how, not for more of what.",
    },
    {
      text: "Each piece has a `ratio`, the width of its picture divided by its height. All get about the same area, so a wide one is lower and none is louder than the others.",
      code: 'picture: <img src="/work/marrow.jpg" alt="A shop front with gold letters" />, ratio: 4 / 5',
    },
    {
      text: "`availability` says whether you take work, and `place` shows the time where you are. Its `timeZone` is a name such as Europe/Lisbon. Each of the lines can be `null`.",
    },
  ],
  accessibility:
    "The sentence is the page's h1. The work is a list of links with a name of its own, and scrolls as every page does: by touch, by trackpad, and with the Tab key, which brings the next piece into view. What the colour of the dot means stands beside it in words. The clock is empty until the page has started, and keeps its place meanwhile.",
} as const satisfies Item;
