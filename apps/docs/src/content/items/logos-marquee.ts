import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "logos-marquee",
  category: "website-templates",
  family: "logos",
  title: "Logos: Moving Rows",
  description: "Marks that glide past in one or two rows, with a button that stops them.",
  keywords: ["logos", "clients", "customers", "marquee", "ticker", "social proof", "logo carousel"],
  makeItYours: [
    {
      text: "Our clients are invented, so each says `sample: true`, and the word Sample stands beside the sentence as long as one does. Put your own in place of the whole lines, and only those who agreed to stand here.",
    },
    {
      text: "The marks are elements in `logos-marquee-data.tsx`. Put an `img` or an inline SVG in place of each `SampleLogo`, with the client's name as its `alt`.",
      code: '{ name: "Osterfen", logo: <img src="/logos/osterfen.svg" alt="Osterfen" className="h-7 w-auto" /> }',
    },
    {
      text: "Ten marks and more can go in two rows, the second one the other way. `speed` is a factor, and `bleed={false}` keeps the rows to the width of the text.",
      code: "<LogosMarquee rows={2} speed={0.75} />",
    },
    {
      text: "Fewer than five marks stand still, and there is no button then: the same mark twice in view looks poor.",
    },
    {
      text: "Leave the button where it is. Many people can't read beside something that moves, and holding the mouse over it is no way to stop it on a phone.",
    },
  ],
  accessibility:
    "The marks are a list named by the sentence above them, and each is read once, however often it is drawn. The button comes before the rows and says what it does next. A mark that is a link is brought into view when it gets the focus. The section has no heading, so it adds no landmark.",
  motion:
    "40 pixels a second. The rows stop by the button, under the mouse, while a mark has the focus, and out of view. A row that was stopped can be moved by hand. With reduced motion nothing moves: all marks stand below each other in rows, and the button is gone.",
} as const satisfies Item;
