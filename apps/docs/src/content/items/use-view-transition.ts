import type { UseViewTransitionReturn, ViewTransitionOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<ViewTransitionOptions> = {
  names: {
    type: "Record<string, Element | null | (() => Element | null)>",
    description:
      "Gives elements a `view-transition-name` for this one run, so that the browser moves them by themselves. A function is asked twice: before the change for the old element, and after it for the new one. Any text will do, such as an id; in your CSS it stands as `CSS.escape` writes it.",
  },
  types: {
    type: "readonly string[]",
    description:
      "Kinds of change for your CSS, as in `:active-view-transition-type(back)`. A browser that doesn't know them runs without.",
  },
};

const rows: PropDocs<UseViewTransitionReturn> = {
  transition: {
    type: '(update, options?) => Promise<"finished" | "skipped">',
    description:
      "Makes the change and moves the page over to it. `update` sets your state, and may be async. The promise ends with the run, and fails with the error of `update`. The function is the same in every render.",
  },
  running: {
    type: "boolean",
    description: "`true` from the call until the last run is through. `false` on the server.",
  },
};

export default {
  kind: "hook",
  id: "use-view-transition",
  title: "useViewTransition",
  description: "Moves the page to its new look, and lets one element grow out of another.",
  category: "hooks",
  keywords: [
    "view transition",
    "shared element",
    "page transition",
    "morph",
    "crossfade",
    "startViewTransition",
    "hero animation",
  ],
  imports: ["Button", "useViewTransition"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Cover() {
  const { transition } = useViewTransition();
  const [isLarge, setIsLarge] = useState(false);
  const cover = useRef<HTMLDivElement>(null);

  return (
    <>
      <Button
        onClick={() =>
          transition(() => setIsLarge(!isLarge), { names: { cover: () => cover.current } })
        }
      >
        {isLarge ? "Make it smaller" : "Make it larger"}
      </Button>
      <div ref={cover} className={isLarge ? "h-64 bg-primary" : "size-16 bg-primary"} />
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-view-transition-basic", "use-view-transition-order"],
  exampleTitles: {
    "use-view-transition-basic": "A picture that grows out of a small one",
    "use-view-transition-order": "A list in another order",
  },
  notes: [
    {
      id: "names",
      title: "One name, one element",
      text: "What has no name of its own fades over with the rest of the page. Two elements with the same `view-transition-name` at one time, and the browser moves nothing at all. So the hook takes the name from the old element before the new one gets it, and from that one at the end. Rows of a list, which all move at once, are easier with a name of their own in `style`.",
    },
    {
      id: "presses",
      title: "Presses while it runs",
      text: "The browser lays its pictures over the page, and they take the presses. So keep the runs short. With this CSS only what has a name moves, the rest changes at once, and presses reach it all the while.",
      code: `:root {
  view-transition-name: none;
}
::view-transition {
  pointer-events: none;
}
::view-transition-group(*) {
  animation-duration: 200ms;
}`,
      lang: "css",
    },
    {
      id: "async",
      title: "A change that has to load something",
      text: "The page stands still, as a picture, from the call until `update` is through, and a browser gives up after some seconds. So load first and call `transition` with what came.",
      code: `const album = await fetchAlbum(id);
await transition(() => setAlbum(album));`,
    },
    {
      id: "router",
      title: "With a router",
      text: "Call its navigation inside, and return its promise if it gives one. Routers let React draw the new page with low priority, and the picture waits for that: up to half a second with a promise, a tenth without. A page that is still loading by then comes in without moving, and so may one whose code or data React only asks for as it draws it: let the promise wait for those too. When your router has view transitions of its own, take only one of the two.",
      code: `const navigate = useNavigate();
<Button onClick={() => transition(() => navigate("/albums/7"))}>Open</Button>`,
    },
    {
      id: "without",
      title: "Where nothing moves",
      text: "In a browser without view transitions, in a hidden tab, with reduced motion and in a paused Motion Scope, the change is simply made, and the promise says `skipped`. When a second run begins, the first ends there, and its change is made before.",
    },
  ],
  signature: "useViewTransition(): UseViewTransitionReturn",
  parameters: {
    "transition.update": {
      type: "() => void | Promise<unknown>",
      required: true,
      description:
        "Sets the state that changes the page. It runs in the browser's next frame, so read what it depends on inside it.",
    },
    "transition.options.names": options.names,
    "transition.options.types": options.types,
  },
  returns: {
    type: "UseViewTransitionReturn",
    description: "The function that makes a change, and whether one is running.",
    rows,
  },
  accessibility:
    "With reduced motion the change is made without a run. The focus isn't touched: when the element that has it goes away with the change, focus the next one in an effect of your new view. Don't disable the button while it runs, or it loses the focus.",
  motion:
    "The browser draws it from pictures of the page before and after, 250 ms long unless your CSS says otherwise.",
} as const satisfies Item;
