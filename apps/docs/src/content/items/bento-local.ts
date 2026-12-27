import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "bento-local",
  category: "website-templates",
  family: "bento",
  title: "Bento: A Place at a Glance",
  description: "Open or closed, the phone, the way, today's dish and pictures, in small cells.",
  trades: ["food", "local-services", "health"],
  keywords: [
    "bento grid",
    "local business",
    "cafe",
    "opening hours",
    "directions",
    "dish of the day",
    "shop",
  ],
  makeItYours: [
    {
      text: "The hours, the address and the phone are one record, `place` in `bento-local-data.tsx`. Hand the same one to your footer, and the two always agree. Our sample stands still on a Thursday noon: put `at = null` there, and it goes by the clock.",
    },
    {
      text: "`offers` has a dish or an offer for each weekday, from 0 for Sunday. On a day without one, on a holiday and once the door is shut, that of the next open day stands there, with the name of the day.",
      code: 'offers={{ 4: { title: "Split pea soup", price: 5.8 } }}',
    },
    {
      text: "What you leave out has no cell, and the others close up: a place without a phone, without offers or without pictures. Yours go into `bento-local-pictures.tsx`.",
      code: "<BentoLocal offers={null} pictures={[]} />",
    },
    {
      text: "The small plan is for the eye, and asks no map service for anything. Draw your own streets into `plan`, or say `null`. `wayHref` is another map than Google's for the way.",
    },
  ],
  accessibility:
    "The cells stand in the order in which people need them, also where the picture is the largest. The phone and the way are links that say the number and the street, and the whole cell can be pressed. Whether it is open is said in words, by the clock of the place, and the hours are a table that marks today. The plan is hidden from screen readers, as the address stands beside it.",
} as const satisfies Item;
