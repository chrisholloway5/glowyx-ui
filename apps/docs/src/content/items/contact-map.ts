import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "contact-map",
  category: "website-templates",
  family: "contact-ways",
  title: "Contact: Where We Are",
  description: "A map with your place on it, today's hours, and how to get there.",
  trades: ["local-services", "food", "health"],
  keywords: [
    "find us",
    "location",
    "directions",
    "store location",
    "opening hours",
    "address",
    "map section",
  ],
  makeItYours: [
    {
      text: "Everything about the place stands once, as `place` in `contact-map-data.tsx`: the name, the address, the phone and the hours, with holidays as their `overrides`. Our sample stands still on a Thursday. Put `at = null` there, and the open line goes by the clock of the place.",
    },
    {
      text: "The plan is a drawing with your door on it. Draw the blocks between your streets in any vector program and take their path, or put a picture of a map into `picture`. `door` says where on it you are, and that point stays in sight at every width.",
      code: 'export const plan: StreetPlan = {\n  size: [960, 480],\n  door: [590, 188],\n  picture: <img src="/streets.webp" alt="" />,\n};',
    },
    {
      text: "A map service is possible too. Nothing is asked of it until somebody presses the button, which says whose content that loads. Many countries want exactly that.",
      code: '<ContactMap service={{ src: "https://www.openstreetmap.org/export/embed.html?bbox=…" }} />',
    },
    {
      text: "`Show the way` opens Google Maps with your address and no starting point. `wayHref` leads to another one.",
    },
    {
      text: "Always say something about steps. With `stepFree={null}` people read that they can ask you.",
    },
  ],
  accessibility:
    "The map is a figure whose name says in a sentence where you are, and the same sentence stands above it. Its pin is a button with your name. The address, the hours and the ways are all there as text, so nobody needs the map. The hours are a table that marks today, and whether you are open is said in words. On a page that is written from right to left the map isn't mirrored, and the card changes sides.",
  keyboard: [
    { keys: "Tab", action: "Goes to the way, the phone and the pin on the map." },
    { keys: "Enter", action: "On the pin, opens its note." },
    { keys: "Escape", action: "Closes the note." },
  ],
} as const satisfies Item;
