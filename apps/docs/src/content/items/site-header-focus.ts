import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-focus",
  category: "website-templates",
  family: "site-headers",
  title: "Site Header for One Task",
  description:
    "Only the logo, the step that people are at, somebody to ask and a way out: no other link.",
  keywords: [
    "distraction free header",
    "booking header",
    "application form",
    "funnel",
    "progress steps",
    "save and exit",
    "minimal header",
  ],
  makeItYours: [
    {
      text: "The steps, the number to call and the way out stand in `site-header-focus-data.tsx`. `current` is the step that people are at, from 1.",
      code: "<SiteHeaderFocus current={2} />",
    },
    {
      text: "Give the last page one step more than there are, and no way out: all is done, and the logo leads home.",
      code: "<SiteHeaderFocus current={5} leave={null} />",
    },
    {
      text: "Without steps the middle has the name of the task, or nothing.",
      code: '<SiteHeaderFocus steps={[]} title="Your application" />',
    },
    {
      text: "Whether the steps stand in the bar by name follows from their words and from the room beside the logo. If yours is wider than 128 px, say so in rem as `logoWidth`.",
      code: '<SiteHeaderFocus brand={<img src={logo} alt="Harthollow" width={200} height={28} />} logoWidth={12.5} />',
    },
    {
      text: "`onLeave` runs before the way out and before the logo. Hold it with `event.preventDefault()` and ask, but only when something would be lost. `useLeaveGuard` holds both by itself, as they are links.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Goes from the logo to the steps that are done, to the number and to the way out.",
    },
  ],
  accessibility:
    "The steps are an ordered list with the name “Progress”. The current one has `aria-current`, and those before it say that they are done. Steps to come are words and no links. Where the list has no room, a line says “Step 2 of 4” and the step's name, so it is never the line alone that says it. On a phone the number and the way out are signs of 44 px, and keep their names for a screen reader.",
  motion: "None.",
} as const satisfies Item;
