import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-publication",
  category: "website-templates",
  family: "site-footers-special",
  title: "Publication Footer",
  description: "The newest pieces first, then the letter, the subjects and who answers for it all.",
  keywords: ["magazine footer", "newspaper", "blog footer", "imprint", "corrections", "newsletter"],
  makeItYours: [
    {
      text: "All of it stands in `site-footer-publication-data.tsx`. `paper` asks for a masthead and a page of corrections: without them the types complain, as readers judge a paper by these two.",
    },
    {
      text: "Under an article, pass its id. It leaves the list, and the next newest takes its place.",
      code: '<SiteFooterPublication reading="back-in-the-water" />',
    },
    {
      text: "The field for the letter sends nothing yet and says so. Your request goes into `subscribe` in `site-footer-publication-letter.tsx`; then take `sample` out of the labels.",
    },
    {
      text: 'If your pieces have a time beside their day, pass the paper\'s own `timeZone`, such as `"Europe/London"`.',
    },
    { text: "`action`, `correction` and `letter` are left out with `null` or `false`." },
  ],
  accessibility:
    "One landmark holds a navigation named Footer, whose parts each have a heading and a list. Dates are `time` elements. On a phone the order is the same as in the code: three pieces to read, the letter, the subjects, the paper. The field says what is wrong with an address in words, beside it.",
} as const satisfies Item;
