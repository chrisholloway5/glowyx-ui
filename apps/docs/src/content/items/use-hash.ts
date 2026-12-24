import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-hash",
  title: "useHash",
  description: "The part of the address after #, to open a tab or an answer from a link.",
  category: "hooks",
  keywords: ["location.hash", "anchor", "fragment", "deep link", "hashchange", "link to a tab"],
  imports: ["Tabs", "TabsContent", "TabsList", "TabsTrigger", "useHash"],
  usage: `const tabs = ["details", "delivery"];

export function Teapot() {
  const [hash, setHash] = useHash();
  const tab = tabs.includes(hash) ? hash : "details";

  return (
    <Tabs value={tab} onValueChange={(next) => setHash(String(next))}>
      <TabsList aria-label="Teapot">
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="delivery">Delivery</TabsTrigger>
      </TabsList>
      <TabsContent value="details">Stoneware, for four cups.</TabsContent>
      <TabsContent value="delivery">It leaves us the next working day.</TabsContent>
    </Tabs>
  );
}`,
  clientUsage: true,
  examples: ["use-hash-basic", "use-hash-accordion"],
  exampleTitles: {
    "use-hash-basic": "A tab that a link can open",
    "use-hash-accordion": "A link to one answer",
  },
  notes: [
    {
      id: "unknown",
      title: "Compare it with what you know",
      text: "Anybody can write anything into an address, and old links live long. Look the value up in your own list and fall back when it isn't there, as the usage above does.",
    },
    {
      id: "writing",
      title: "What setHash does",
      text: "It changes the entry in the browser's history in place, so ten tabs aren't ten steps back, and it scrolls nothing. The search part and the router's state stay. With `push` it adds an entry, to which Back returns. With `scroll` the browser goes to the element with that id, as a link would. `null` takes the `#` away as well.",
      code: 'setHash("delivery");\nsetHash("delivery", { history: "push" });\nsetHash("delivery", { scroll: true });\nsetHash(null);',
    },
    {
      id: "server",
      title: "On a server",
      text: "A browser never sends the hash, so a server can't know it. The hook gives `server` there and while React takes the page over, and the real value before the next paint. The server's HTML itself shows the fallback for a moment.",
    },
    {
      id: "others",
      title: "Not for filters",
      text: "Filters, sorting and the page of a list belong in the search part, which a server can read: use `useAddressState`. For the section that is being read there is `useScrollSpy`.",
    },
  ],
  signature: "useHash(options?: UseHashOptions): [hash: string, setHash: SetHash]",
  parameters: {
    "options.server": {
      type: "string",
      default: '""',
      description: "The value on a server and until React has taken the page over.",
    },
  },
  returns: {
    type: "[hash, setHash]",
    description: "The hash, and a function that changes it.",
    rows: {
      hash: {
        type: "string",
        description:
          'The text after #, decoded, or "" when there is none. What can\'t be decoded is given as it stands.',
      },
      setHash: {
        type: '(next: string | null, options?: { history?: "replace" | "push"; scroll?: boolean }) => void',
        description:
          "Writes it, and tells every useHash on the page. It is always the same function.",
      },
    },
  },
  accessibility:
    "When a link opens a folded answer, bring it into view: an ordinary link and `scroll: true` do that, and `scrollToElement` can move the focus there too. A tab that changes because of the address alone isn't announced.",
} as const satisfies Item;
