import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "testimonial-split",
  category: "website-templates",
  family: "testimonials-evidence",
  title: "Testimonial: Portrait and Results",
  description: "One customer's words beside a tall picture, and below them what was measured.",
  keywords: [
    "customer story",
    "case study quote",
    "results",
    "social proof",
    "metrics",
    "reference",
    "outcome",
  ],
  makeItYours: [
    {
      text: "The words, the picture and the results stand in `testimonial-split-data.tsx`. All of it says what belongs there and is marked as a sample. Delete `sample: true` when the words are real.",
    },
    {
      text: "A result is a `value`, a `label` and a `basis`: against what it was measured, over what time, and who counted. If the basis is missing, the console says so while you develop. Ours are noughts, so that no invented figure goes live.",
      code: '{ value: "−40%", label: "Water for the lawn", basis: "Summer of 2026 against 2024, by the meter" }',
    },
    {
      text: "The `picture` is tall on a wide page, square on a tablet and flat on a phone. `focalPoint` says where the face is, so that it stays in sight in all three. Where the photo shows more than the person, pass an `img` with an `alt` of its own.",
      code: 'picture={{ picture: "/garden.jpg", focalPoint: { x: 0.4, y: 0.3 } }}',
    },
    {
      text: 'With `side="end"` the picture changes sides. Without a picture, a small one stands beside the name.',
      code: '<TestimonialSplit side="end" />',
    },
  ],
  accessibility:
    "A section without a title, so `labels.name` names it. The words are a quotation in a figure that is named by who said it, and the results are a description list: a screen reader hears what was measured, the figure, and against what. This order is the same at every width, on either side of the picture. A figure never wraps: a long one is set smaller.",
  motion:
    "None. A number that counts up can't be read while it does, and says nought in a screenshot.",
} as const satisfies Item;
