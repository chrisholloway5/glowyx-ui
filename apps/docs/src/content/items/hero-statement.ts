import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "hero-statement",
  category: "website-templates",
  family: "heroes-editorial",
  title: "Statement Hero",
  description: "One sentence as large as the page, with small pictures between its words.",
  keywords: [
    "hero",
    "agency",
    "studio",
    "big type",
    "typographic hero",
    "headline with images",
    "landing page",
  ],
  makeItYours: [
    {
      text: "The sentence is `text.title` in `hero-statement-data.tsx`. `{1}` and `{2}` say where the pictures stand, each after the word it goes with. Leave the marks out, and it is a sentence of words alone.",
      code: 'title: "We make plain things {1} that outlive {2} their fashion."',
    },
    {
      text: "Eight to sixteen words look right. The size is worked out from the length of the sentence and from its longest word, so a longer one gets smaller letters and none runs off a phone.",
    },
    {
      text: "Put your own pictures in `pictures`, in the order of their numbers. Each fills a small box that is nearly twice as wide as high, so choose a detail with one thing in it. The corners follow your theme's radius.",
      code: 'pictures: [<img key="chair" src="/chair.jpg" alt="" />]',
    },
    {
      text: "`place` shows the time where you are; its `timeZone` is a name such as Europe/Brussels. The text, the place and the round button can each be `null`.",
    },
  ],
  accessibility:
    "The heading is one plain sentence: the pictures in it are decoration, and a screen reader passes over them. A picture never begins a line, since it hangs on the word before it. The round button has its words beside it, and both are one link. With larger text the sentence grows as well.",
  motion:
    "A picture grows when the mouse is over it, and nothing else depends on that. With reduced motion it does so at once.",
} as const satisfies Item;
