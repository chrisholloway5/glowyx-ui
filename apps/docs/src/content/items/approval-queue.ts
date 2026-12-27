import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "approval-queue",
  title: "Approval Queue",
  description: "Things that wait for a decision, one after another: read, approve or send back.",
  category: "app-templates",
  family: "work-queues",
  keywords: [
    "approvals",
    "inbox",
    "expenses",
    "review queue",
    "bulk approve",
    "undo",
    "sign off",
    "workflow",
  ],
  makeItYours: [
    {
      text: "Pass `items` and `actions`. `decide` gets the ids, `yes`, `no` or `back`, and the note. Answer `{ ok: false, message }` to refuse all of them, or `{ ok: true, data }` with a reason for each id that was refused. A refused one comes back to its place with the reason.",
      code: `const actions = {
  decide: ({ ids, decision, note }) =>
    post("/api/approvals", { ids, decision, note }, { keepalive: true }),
};`,
    },
    {
      text: "A decision goes out after `undoFor`, at the next decision, or when the page is hidden or left, and only once. Undo takes it back before that. Send with `keepalive`, so that the request outlives the page, and check on your server that the thing still waits. After 30 seconds without an answer the page says that nobody knows.",
    },
    {
      text: "When somebody else decides, pass the thing with `decided`, or leave it out. A decision of yours that wasn't sent yet for it is dropped, and the page says so. A thing with another `at`, amount, fact, rule or file counts as a new question: what was decided about the old one isn't sent.",
    },
    {
      text: "Facts, rules and files may come later: pass `load`, and it is asked for the open one and the next. Until then nobody can decide. Give `broken`, the number of rules it breaks, so that the list knows which can be approved together.",
    },
    {
      text: "Single keys are off by default, as they get in the way of screen readers and of dictation. Switch them on with `keys`, and say on your page what they do.",
    },
    {
      text: "The open one stands in the address, so that a link leads to it. A thing with an `href` has a link to its own page.",
    },
    {
      text: "With a router of your own, pass `renderLink` for the links and `navigate` for what stands in the address, from a client component of yours. Hand the page's `searchParams` on as `address`, and the server draws what was asked for.",
      code: `<ApprovalQueue
  renderLink={({ href }) => <NextLink href={href} />}
  navigate={(search) => router.replace(pathname + search, { scroll: false })}
  address={address}
/>`,
    },
  ],
  keyboard: [
    { keys: "A", action: "With `keys`: approves the open one. Never while you write in a field." },
    { keys: "R", action: "With `keys`: opens the reason for refusing it." },
    { keys: "S", action: "With `keys`: skips it. It goes to the end of the list." },
    { keys: "Escape", action: "In the reason field: closes it again." },
  ],
  accessibility:
    "The list is a `nav`. After a decision the focus goes to the title of the next one, and how many are left is said. Nothing reacts for 400 ms after another thing has taken its place, so that a second press hits nothing unread. The Undo button holds the clock while it has the focus or the pointer is on it.",
  motion: "None.",
} as const satisfies Item;
