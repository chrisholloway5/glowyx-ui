import type { UseAnnounceOptions, UseAnnounceReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseAnnounceOptions> = {
  delay: {
    type: "number",
    default: "500",
    description: "How long a message waits for a newer one before it is spoken, in milliseconds.",
  },
  politeness: {
    type: '"polite" | "assertive"',
    default: '"polite"',
    description:
      "Polite waits until the screen reader has finished its sentence. Assertive interrupts it: only for what can't wait, such as work about to be lost.",
  },
};

const rows: PropDocs<UseAnnounceReturn> = {
  announce: {
    type: "(message: string) => void",
    description:
      "Speaks a message, in place of one that still waits. An empty one takes back what waits. The function stays the same at every render.",
  },
  region: {
    type: "ReactNode",
    description:
      "An element that can't be seen. Render it once, always, inside your component's own root.",
  },
};

export default {
  kind: "hook",
  id: "use-announce",
  title: "useAnnounce",
  description: "Says a short message to screen readers, politely and without repeating itself.",
  category: "hooks",
  keywords: ["live region", "aria-live", "screen reader", "announcer", "status message", "a11y"],
  imports: ["useAnnounce"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Likes() {
  const [likes, setLikes] = useState(12);
  const { announce, region } = useAnnounce();

  function like() {
    setLikes(likes + 1);
    announce(\`\${likes + 1} likes\`);
  }

  return (
    <div className="relative">
      <button type="button" onClick={like}>Like</button> {likes} likes
      {region}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-announce-count", "use-announce-filter", "use-announce-again"],
  exampleTitles: {
    "use-announce-count": "A counter that waits for a pause in typing",
    "use-announce-filter": "How many a filter leaves",
    "use-announce-again": "The same message again",
  },
  notes: [
    {
      id: "region",
      title: "Where the region goes",
      text: "A screen reader only hears changes in an element that was there before. So render `region` from the start, not together with the message. Put it inside your component and not at the end of the page: while a modal dialog is open, nothing outside it is read. It is positioned absolutely, so give a parent that scrolls `position: relative`.",
    },
    {
      id: "timing",
      title: "When it speaks",
      text: "The last message within `delay` wins. The text leaves the region after five seconds, so that nobody comes across an old message while reading the page. Your component doesn't render again for any of this. A message that waits is dropped when the component unmounts: if a click closes the panel, call the hook in what stays.",
    },
  ],
  signature: "useAnnounce(options?: UseAnnounceOptions): UseAnnounceReturn",
  parameters: { "options.delay": options.delay, "options.politeness": options.politeness },
  returns: {
    type: "UseAnnounceReturn",
    description: "The function that speaks, and the region it speaks through.",
    rows,
  },
  accessibility:
    'The region is a `role="status"`, or a `role="alert"` when assertive, and takes no focus. Show on screen what you announce as well: not everybody who needs the message uses a screen reader. Don\'t announce what the focus says already, such as the name of a dialog that opens or the state of a pressed button.',
} as const satisfies Item;
