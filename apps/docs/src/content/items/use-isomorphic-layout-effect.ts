import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-isomorphic-layout-effect",
  title: "useIsomorphicLayoutEffect",
  description: "A layout effect that doesn't warn when a server renders it on React 18.",
  category: "hooks",
  keywords: [
    "useLayoutEffect does nothing on the server",
    "useLayoutEffect ssr",
    "layout effect",
    "measure before paint",
    "flicker",
  ],
  imports: ["useIsomorphicLayoutEffect"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Title({ text }: { text: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  const [cut, setCut] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const element = title.current;
    if (element) setCut(element.scrollWidth > element.clientWidth);
  }, [text]);

  return (
    <h2 ref={title} title={cut ? text : undefined} className="truncate">
      {text}
    </h2>
  );
}`,
  clientUsage: true,
  examples: ["use-isomorphic-layout-effect-basic"],
  exampleTitles: {
    "use-isomorphic-layout-effect-basic": "A bubble placed before the first paint",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "Only to measure something and correct it before people see it. The browser waits for it, so slow work in it makes the page stutter. For everything else, such as loading, listening and saving, `useEffect` is right.",
    },
    {
      id: "on-a-server",
      title: "The first look, from a server",
      text: "It runs on no server, so what depends on a size can't be right in a server's HTML. Either hide it until it is measured, with `visibility: hidden` so that it keeps its place, or let CSS find the answer: `clamp()`, container queries and `text-wrap` need no script at all.",
      code: '<div ref={bubble} className={width === null ? "invisible" : undefined}>\n  {text}\n</div>',
    },
    {
      id: "eslint",
      title: "Tell ESLint about it",
      text: "ESLint checks the dependencies of React's own effects only. In a flat config, name this one too:",
      code: `rules: {
  "react-hooks/exhaustive-deps": [
    "warn",
    { additionalHooks: "(useIsomorphicLayoutEffect)" },
  ],
}`,
    },
    {
      id: "biome",
      title: "Tell Biome about it",
      text: "The same for Biome, in the linter's rules of `biome.json`:",
      code: `"correctness": {
  "useExhaustiveDependencies": {
    "level": "error",
    "options": {
      "hooks": [
        { "name": "useIsomorphicLayoutEffect", "closureIndex": 0, "dependenciesIndex": 1 }
      ]
    }
  }
}`,
    },
    {
      id: "react-19",
      title: "On React 19 alone",
      text: "React 19 no longer warns. Once your app has left React 18 behind, you can write `useLayoutEffect` in its place: in a browser the two are the same function.",
    },
  ],
  signature:
    "useIsomorphicLayoutEffect(effect: EffectCallback, dependencies?: DependencyList): void",
  parameters: {
    effect: {
      type: "EffectCallback",
      description:
        "What to do after React has changed the page and before the browser paints it. It may return a function that undoes it.",
    },
    dependencies: {
      type: "DependencyList",
      description:
        "What the effect reads. It runs again when one of them changes. Without a list it runs after every render.",
    },
  },
  returns: { type: "void", description: "Nothing." },
} as const satisfies Item;
