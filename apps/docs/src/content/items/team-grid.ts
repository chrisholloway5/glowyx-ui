import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "team-grid",
  category: "website-templates",
  family: "team",
  title: "Team Portraits",
  description: "Everybody with a portrait, a name and what they do, in an even grid.",
  keywords: ["team section", "about us", "people", "staff", "portraits", "our team", "employees"],
  makeItYours: [
    {
      text: "The people stand in `team-grid-data.tsx`. `picture` is the address of a photo, and `focalPoint` says where the face is in it, so that every head is cut alike.",
      code: '{ id: "ada", name: "Ada Berg", role: "Drawings", picture: "/team/ada.jpg", focalPoint: { x: 0.5, y: 0.3 } }',
    },
    {
      text: "`look` is `plain`, `round` for a small team, or `over` with the names on the pictures.",
      code: '<TeamGrid look="round" />',
    },
    {
      text: "Photos of many years rarely go together. `grey` shows all of them in grey, and each in colour under the pointer.",
      code: "<TeamGrid grey />",
    },
    {
      text: "With an `href` a name leads to a page about them, and the whole card can be pressed.",
    },
    {
      text: "Put them in the order of the alphabet. It never has to be explained.",
    },
  ],
  accessibility:
    "A list, so a screen reader says how many people there are. Names are always in view, never only under a pointer. Each is a heading one level below the title; from 13 people on they are plain text, so that they don't fill the list of headings. Pictures have no text of their own, as the name stands beside them.",
  motion: "None. A picture with a link becomes a little brighter under the pointer.",
} as const satisfies Item;
