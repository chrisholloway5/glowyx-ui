import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "testimonials-grid",
  category: "website-templates",
  family: "testimonials-still",
  title: "Testimonials in a Grid",
  description:
    "Three to nine customer quotes in cards of equal height, each with a name and a role.",
  keywords: ["testimonials", "quotes", "reviews", "customers", "social proof", "wall of love"],
  makeItYours: [
    {
      text: "The quotes stand in `testimonials-grid-data.tsx`. Ours praise nobody: each says what to ask a customer for, and carries the word Sample until you delete its line `sample: true`. Print only what somebody said, with their leave.",
    },
    {
      text: "One quote can be `featured`: it has larger text and, among four or more, the place of two. Put it first or second. The cards of a row fill it, whatever their number.",
    },
    {
      text: "`picture` is the address of a photo, or an element such as the image of your framework. Without one there is no gap:",
      code: 'person: { name: "Customer name", role: "Volunteer", picture: "/people/volunteer.jpg" }',
    },
    {
      text: "A quote takes the other fields of Quote Parts too: a `highlight`, a `source`, a `date`, its language as `lang`. The date is written in the section's `locale`.",
    },
  ],
  accessibility:
    "The quotes are a list, so a screen reader says how many there are, and each is a figure with its speaker as the caption. Names are plain text and no headings. On a phone the first three show; after the button for the others the focus is on the first new one. A very long quote is cut after eight lines, with a button that says whose words it opens.",
} as const satisfies Item;
