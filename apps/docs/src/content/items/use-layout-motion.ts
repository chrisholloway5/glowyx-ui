import type { UseLayoutMotionOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseLayoutMotionOptions> = {
  selector: {
    type: "string",
    default: '"[data-motion-key]"',
    description:
      "Which elements in the container glide. One without data-motion-key glides as long as React keeps the same element.",
  },
  duration: {
    type: "number",
    default: "300",
    description: "How long a glide takes, in milliseconds.",
  },
  size: {
    type: "boolean",
    default: "false",
    description:
      "Whether an element that changes its size grows or shrinks to it as well. What is in it is stretched on the way, but for a child marked data-motion-steady.",
  },
  skip: {
    type: "(element: Element) => boolean",
    description: "Leaves an element out, such as the card that a pointer is dragging.",
  },
};

export default {
  kind: "hook",
  id: "use-layout-motion",
  title: "useLayoutMotion",
  description: "Lets elements glide from where they were to where a render puts them.",
  category: "hooks",
  keywords: [
    "FLIP animation",
    "layout animation",
    "animate reorder",
    "sort animation",
    "auto animate",
    "shared element",
  ],
  imports: ["Button", "useLayoutMotion"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Trees() {
  const [trees, setTrees] = useState(["Oak", "Elm", "Ash"]);
  const list = useRef<HTMLUListElement>(null);
  const measure = useLayoutMotion(list);

  return (
    <>
      <Button
        onClick={() => {
          measure();
          setTrees([...trees].reverse());
        }}
      >
        Turn round
      </Button>
      <ul ref={list}>
        {trees.map((tree) => (
          <li key={tree} data-motion-key={tree}>{tree}</li>
        ))}
      </ul>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-layout-motion-sort", "use-layout-motion-columns", "use-layout-motion-size"],
  exampleTitles: {
    "use-layout-motion-sort": "Sort a list",
    "use-layout-motion-columns": "From one list to another",
    "use-layout-motion-size": "A card that opens",
  },
  notes: [
    {
      id: "measure",
      title: "Where to call it",
      text: "Call `measure()` right before you set the state, and call the hook in the component whose render moves things: it looks for the new places after that component's commit. A measurement holds for one second. Where nobody measured, things jump as they always do, which is right for a first load.",
    },
    {
      id: "keys",
      title: "Names that last",
      text: "`data-motion-key` names the thing and not its place, and is unique in the container: an id, never an index. An element with the same key glides even if React made a new one, as it does when a card goes to another column.",
    },
    {
      id: "size",
      title: "Things that change their size",
      text: "With `size` an element is scaled from its old size, which stretches its words and its corners for as long as the glide takes. Put `data-motion-steady` on the child with the words, and that child keeps its shape. Hide what sticks out with `overflow-hidden`. Don't put elements with keys of their own in one that is scaled.",
    },
    {
      id: "scrolling",
      title: "Lists that scroll",
      text: "Some browsers scroll a list along with an item that moves, so that all of it jumps before anything glides. Turn that off on the box that scrolls:",
      code: ".list {\n  overflow-anchor: none;\n}",
      lang: "css",
    },
    {
      id: "coming-and-going",
      title: "What comes and goes",
      text: "An element that is new is simply there, and one that is gone is gone. Fade it in with a CSS animation of your own if it should be noticed.",
    },
  ],
  signature:
    "useLayoutMotion(containerRef: RefObject<Element | null>, options?: UseLayoutMotionOptions): () => void",
  parameters: {
    containerRef: {
      type: "RefObject<Element | null>",
      description:
        "The element around everything that moves. Places are measured from its corner, so scrolling sets nothing off, and nothing glides when the container itself moves.",
    },
    "options.selector": options.selector,
    "options.duration": options.duration,
    "options.size": options.size,
    "options.skip": options.skip,
  },
  returns: {
    type: "() => void",
    description:
      "Measures where everything is now. The same function at every render, and it renders nothing.",
  },
  accessibility:
    "Only pictures move: the order of the page, the focus and what a screen reader reads are what your render made them. Change the order of the elements themselves and not `order` in CSS, or Tab goes another way than the eye.",
  motion:
    "Everything is measured in one read before the change and one after it, whatever the number of elements, and then moved with `translate` and `scale` by the browser alone. A change in mid-glide goes on from what people see. With reduced motion things are in their new place at once.",
} as const satisfies Item;
