import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-merged-refs",
  title: "useMergedRefs",
  description: "Gives one element to several refs: the caller's, your own and a hook's.",
  category: "hooks",
  keywords: [
    "merge refs",
    "compose refs",
    "combine refs",
    "useComposedRefs",
    "useForkRef",
    "multiple refs",
    "forwardRef",
    "ref callback",
  ],
  imports: ["Input", "useMergedRefs"],
  usageImports: [{ from: "react", names: ["forwardRef", "useEffect", "useRef"] }],
  usage: `export const NameField = forwardRef<HTMLInputElement>(function NameField(_, forwardedRef) {
  const own = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs(forwardedRef, own);

  useEffect(() => own.current?.select(), []);

  return <Input ref={ref} aria-label="Name" defaultValue="Untitled" />;
});`,
  clientUsage: true,
  examples: ["use-merged-refs-basic", "use-merged-refs-cleanup"],
  exampleTitles: {
    "use-merged-refs-basic": "A forwarded ref and one of your own",
    "use-merged-refs-cleanup": "A ref function that observes and cleans up",
  },
  notes: [
    {
      id: "inline-functions",
      title: "Functions written in the render",
      text: "A ref function written in the render is another one each time, so it is let go and set again after every render, as React does without this hook. The other refs don't notice: an observer behind one of them goes on. If the function starts something, keep it with `useCallback`.",
    },
    {
      id: "clean-up",
      title: "Clean-ups, on React 18 too",
      text: "A ref function may return a function that undoes what it did. That one is called when the element goes, and the ref function isn't called with `null`. React knows this from version 19 on; here it works on React 18 as well. A ref function that returns nothing gets `null`, as ever.",
    },
    {
      id: "order",
      title: "Order and errors",
      text: "The refs are set in the order you give them and let go in reverse. If one throws, the others are still set, and the error goes on to your error boundary.",
    },
    {
      id: "event-handlers",
      title: "More than refs",
      text: "To join whole sets of props, with their handlers, classes and styles, take `mergeProps` from Base UI. It doesn't merge refs, so the two go together.",
      code: 'import { mergeProps } from "@base-ui/react/merge-props";',
    },
  ],
  signature: "useMergedRefs<E>(...refs: (Ref<E> | undefined)[]): RefCallback<E>",
  parameters: {
    refs: {
      type: "(Ref<E> | undefined)[]",
      description:
        "Ref objects and ref functions in any mix. undefined and null are skipped, so an optional ref needs no check.",
    },
  },
  returns: {
    type: "RefCallback<E>",
    description: "The ref for the element. It is the same function in every render.",
  },
} as const satisfies Item;
