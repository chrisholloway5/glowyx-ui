import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "cta-bar",
  category: "website-templates",
  family: "calls-plain",
  title: "Call to Action in One Row",
  description: "A slim band with a sentence at one end and the button at the other.",
  keywords: ["call to action", "cta", "banner", "band", "phone number", "strip"],
  makeItYours: [
    {
      text: "The words stand in `cta-bar-data.tsx`. Let the title be a moment that somebody may be in right now, and the sentence what you do about it.",
    },
    {
      text: '`look` is `"lines"`, between two hairlines, `"band"`, from edge to edge, or `"card"`. A band is muted, and any `tone` of Section takes the place of that:',
      code: '<CtaBar look="band" tone="primary" />',
    },
    {
      text: "A phone number is a link to `tel:` with the number as its words, so people can read it out or dial it by hand. Any other second way does as well, and `secondAction={null}` leaves it out.",
    },
    {
      text: "Children take the place of the buttons, such as a form with one field:",
      code: '<CtaBar title="Want the page to print?">\n  <SignupForm size="lg" buttonLabel="Send it to me" onSubscribe={subscribe} />\n</CtaBar>',
    },
  ],
  accessibility:
    "A section named by its title, an h2, or an h3 with `headingLevel={3}` in the middle of an article. The words come before the buttons, for the eye and for a screen reader. The buttons go below the words where there is no room beside them, by the width of the place it stands in and not by the window's. A phone number keeps its order on a page that is read from the right.",
} as const satisfies Item;
