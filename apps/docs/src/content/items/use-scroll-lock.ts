import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-scroll-lock",
  title: "useScrollLock",
  description: "Keeps the page behind from scrolling, without a jump, until the last one lets go.",
  category: "hooks",
  keywords: [
    "body scroll lock",
    "prevent scrolling",
    "overflow hidden",
    "layout shift",
    "scrollbar-gutter",
    "modal",
    "fullscreen menu",
    "iOS",
  ],
  imports: ["Button", "useScrollLock"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Menu() {
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useScrollLock(open);

  const show = () => {
    menu.current?.showModal();
    setOpen(true);
  };

  return (
    <>
      <Button onClick={show}>Menu</Button>
      <dialog
        ref={menu}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        className="overflow-y-auto overscroll-contain"
      >
        <Button onClick={() => menu.current?.close()}>Close</Button>
      </dialog>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-scroll-lock-basic", "use-scroll-lock-box"],
  exampleTitles: {
    "use-scroll-lock-basic": "A menu over the whole page",
    "use-scroll-lock-box": "One box",
  },
  notes: [
    {
      id: "not-needed",
      title: "Our popups do it already",
      text: "Dialog, Alert Dialog, Drawer and the other popups lock the page themselves where that is right. This hook is for a menu, a lightbox or an intro of your own. Both kinds may be open at once and close in any order.",
    },
    {
      id: "inside",
      title: "What must go on scrolling",
      text: "Give the open part `overflow-y-auto` and `overscroll-contain`. The first lets it scroll, the second keeps its end from pulling at what is behind.",
      code: '<div className="fixed inset-0 overflow-y-auto overscroll-contain">…</div>',
    },
    {
      id: "gutter",
      title: "The place of the scrollbar",
      text: "Where the page has a scrollbar that takes up room, its place is kept, so nothing moves sideways. It then shows the background of the page, also beside something with `fixed inset-0`. Pass `keepGutter: false` if what opens hides everything and should fill that strip too. Safari before 18.2 can't keep the place, and WebKit keeps none for a scrollbar that the page draws itself with `::-webkit-scrollbar`. There a padding on the right holds it. Only what is `fixed` to the right edge still moves by the bar's width.",
    },
    {
      id: "phones",
      title: "On an iPhone",
      text: "Safari lets some drags through although the page is locked. The hook holds those as well, but not a drag that scrolls a box inside, moves a range input or marks text, and never two fingers: zooming always works.",
    },
    {
      id: "styles",
      title: "What it changes",
      text: "It sets an attribute on `html`, on `body` too if that scrolls by itself, or on the box, and adds one small style sheet by script, which a strict security policy allows. It writes over no inline style, so there is no old value that could be put back wrongly. Where a padding holds the scrollbar's place, its width stands in a variable on the element. The page stays where it was scrolled to. `focus()`, a link to a place on the page and the browser's search can still move it.",
    },
  ],
  signature: "useScrollLock(active?: boolean, options?: UseScrollLockOptions): void",
  parameters: {
    active: {
      type: "boolean",
      default: "true",
      description: "Whether to hold it. It is free again when the last lock has let go.",
    },
    "options.target": {
      type: "RefObject<HTMLElement | null>",
      description: "The box to lock, and only that. Without it the whole page is locked.",
    },
    "options.keepGutter": {
      type: "boolean",
      default: "true",
      description: "Holds the place of a scrollbar that was there, so that nothing moves sideways.",
    },
  },
  returns: {
    type: "void",
    description: "Nothing. The lock ends when the component leaves the page.",
  },
  accessibility:
    "Lock the page only while something covers it and the rest can't be reached, as with the browser's own `showModal()`. Otherwise people who zoom or use the keyboard are stuck in front of a page that doesn't move.",
  size: {
    limit: 1750,
    why: "Safari lets drags through and keeps no room for some scrollbars, and the hook makes up for both.",
  },
} as const satisfies Item;
