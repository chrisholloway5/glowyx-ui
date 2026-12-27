import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "deals-board",
  title: "Deals Board",
  description: "Sales chances by stage with sums, what is expected and which have gone quiet.",
  category: "app-templates",
  family: "work-tasks",
  keywords: [
    "sales pipeline",
    "crm",
    "deals",
    "forecast",
    "kanban",
    "opportunities",
    "won and lost",
  ],
  makeItYours: [
    {
      text: "Pass `stages`, `deals` and `actions`. A stage may ask for a day, an amount or a reason before a deal moves there, with a `question` in words of its own. `move` and `close` answer `{ ok: false, message }` to refuse, and the card goes back.",
      code: `const actions = {
  move: ({ id, to, answer }) => post(\`/api/deals/\${id}/stage\`, { to, answer }),
  close: ({ id, as, reason }) => post(\`/api/deals/\${id}/close\`, { as, reason }),
};`,
    },
    {
      text: "Pass `rates` for deals in other currencies: what one unit of each is worth in the board's, and the day of the rate. Without a rate a deal is shown apart and isn't in the sums, and the expected sum says so. Leave `amount` out while nobody knows it.",
    },
    {
      text: "The board keeps a move until `deals` says something else. Pass your new list when your server has answered. When somebody else changes a deal that is being asked about, the question closes and the page says so. After 30 seconds without an answer it says that nobody knows.",
    },
    {
      text: "A deal with an `href` leads to its own page. Deals whose stage isn't among `stages` stand in a column of their own, so that none gets lost.",
    },
    {
      text: "Deals stand in each column by the day of their next step, so there is no order by hand. The search and the owner stand in the address.",
    },
    {
      text: "With a router of your own, pass `renderLink` for the links and `navigate` for what stands in the address, from a client component of yours. Hand the page's `searchParams` on as `address`, and the server draws what was asked for.",
      code: `<DealsBoard
  renderLink={({ href }) => <NextLink href={href} />}
  navigate={(search) => router.replace(pathname + search, { scroll: false })}
  address={address}
/>`,
    },
  ],
  keyboard: [
    { keys: "Alt + ← →", action: "On a card's handle: moves the deal to the stage beside it." },
    { keys: "Enter or Space", action: "On a card's handle: opens a menu of the other stages." },
    { keys: "Escape", action: "In the question at a card: puts the deal back." },
  ],
  accessibility:
    "Each stage is a group named after it and described by its number and sum. A card says its company, amount and next step. Every move is also in the menu of the card, with Won and Lost. Quiet is a word beside its icon.",
  motion: "A card that moves glides to its place, and just stands there with reduced motion.",
} as const satisfies Item;
