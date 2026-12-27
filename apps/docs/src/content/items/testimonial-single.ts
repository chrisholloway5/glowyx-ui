import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "testimonial-single",
  category: "website-templates",
  family: "testimonials-still",
  title: "Single Testimonial",
  description: "One strong quote alone, large, with the person and their company.",
  keywords: ["quote", "testimonial", "customer quote", "social proof", "review", "big quote"],
  makeItYours: [
    {
      text: "The quote stands in `testimonial-single-data.tsx`. Ours says what to ask a customer for, and carries the word Sample until you delete its line `sample: true`. Print only what somebody said, with their leave.",
    },
    {
      text: "`look` is `center`, a pause between two sections, or `portrait`, with a tall picture of the person beside their words.",
      code: '<TestimonialSingle look="portrait" portrait={<img src="/people/ines.jpg" alt="" />} />',
    },
    {
      text: "The size of the words follows their number: up to about 25 words the largest, up to 45 one step less, and beyond that a text to read.",
    },
    {
      text: "One passage can be marked, the `highlight`, as it stands in the text. Without a logo, a picture or a story there is no gap.",
    },
  ],
  accessibility:
    "The section has no title, so its name, for a screen reader, is `labels.name`. The words are a quote in a figure, with the speaker as its caption. The quotation marks are those of the page's language. On a phone the lines begin at one edge, since centred ones are hard to read there.",
} as const satisfies Item;
