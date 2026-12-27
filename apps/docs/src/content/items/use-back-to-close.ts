import type { UseBackToCloseOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseBackToCloseOptions> = {
  enabled: {
    type: "boolean",
    default: "true",
    description:
      "`false` where nobody goes back with a gesture, such as in a wide layout. It may change while something is open.",
  },
};

export default {
  kind: "hook",
  id: "use-back-to-close",
  title: "useBackToClose",
  description: "Lets Back, and a phone's back gesture, close a dialog instead of leaving the page.",
  category: "hooks",
  keywords: [
    "back button closes modal",
    "back gesture",
    "android back",
    "popstate",
    "browser history",
    "close dialog on back",
    "swipe back",
  ],
  imports: [
    "Button",
    "Dialog",
    "DialogContent",
    "DialogDescription",
    "DialogTitle",
    "DialogTrigger",
    "useBackToClose",
  ],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function SizeGuide() {
  const [open, setOpen] = useState(false);
  useBackToClose(open, () => setOpen(false));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>Size guide</DialogTrigger>
      <DialogContent>
        <DialogTitle>Size guide</DialogTitle>
        <DialogDescription>Between two sizes, take the larger one.</DialogDescription>
      </DialogContent>
    </Dialog>
  );
}`,
  clientUsage: true,
  examples: ["use-back-to-close-basic", "use-back-to-close-ask"],
  exampleTitles: {
    "use-back-to-close-basic": "A dialog that Back closes",
    "use-back-to-close-ask": "Ask before text is lost",
  },
  notes: [
    {
      id: "history",
      title: "What it does to the history",
      text: "While something is open there is one entry more in the browser's history, with the same address and with whatever your router keeps in its state. Back takes the entry away. Closed with a button or Escape, the entry is taken away for you, and the page stays where it is scrolled to.",
    },
    {
      id: "router",
      title: "What your router hears",
      text: "Of each way back, as of any Back, and it finds the address it is at already. TanStack Router scrolls to the top then, unless you give it `scrollRestoration`. A guard that stops every step, such as `useBlocker(true)` in React Router, stops this one too: give it a function that compares the two addresses.",
    },
    {
      id: "layers",
      title: "One in another",
      text: "All users of the hook share one list. Each Back closes what was opened last, so a list of colours goes before the filters it was opened from. Close one and open another in the same press, and the entry is handed on.",
    },
    {
      id: "address",
      title: "Filters that change the address",
      text: "Closed with a button, a drawer whose filters stand in the address leaves its entry there, and the filters stay. The next Back undoes them. Back while the drawer is open does both at once.",
    },
    {
      id: "links",
      title: "A link inside",
      text: "A link may close the dialog in the press that leads away. The entry stays behind, and is passed by when somebody comes back. Code that moves on, such as `router.push()`, must not close it at the same moment, as going back would call the new page off: let the dialog go with its page, or close it once the address is another one.",
    },
    {
      id: "chrome",
      title: "Opened by nobody",
      text: "Browsers let Back pass by entries that a page added before anybody pressed or typed anything. For a dialog that opens by itself, or a question that a Back has brought up, the next Back may leave the page all the same.",
    },
  ],
  signature:
    "useBackToClose(open: boolean, onClose: () => void, options?: UseBackToCloseOptions): void",
  parameters: {
    open: { type: "boolean", description: "Whether it is open: what your dialog gets too." },
    onClose: {
      type: "() => void",
      description:
        "Called when Back asks to close it. Leave it open to ask something first, and the next Back is heard again.",
    },
    ...options,
  },
  returns: { type: "void", description: "Nothing: it calls `onClose`." },
  accessibility:
    "It is one more way out and replaces none: Escape, a close button and the focus stay the business of the dialog. On a phone with a screen reader the back gesture works the same.",
} as const satisfies Item;
