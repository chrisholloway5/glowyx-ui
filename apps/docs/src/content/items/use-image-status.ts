import type { UseImageStatusReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseImageStatusReturn> = {
  status: {
    type: '"idle" | "loading" | "loaded" | "error"',
    description:
      "`idle` without an address, `error` when there is no picture at it. A new address is `loading` from its first render on.",
  },
  ref: { type: "RefCallback<HTMLImageElement>", description: "For the img, as are the next two." },
  onLoad: { type: "(event) => void", description: "Hears that the picture is there." },
  onError: { type: "(event) => void", description: "Hears that it isn't." },
};

export default {
  kind: "hook",
  id: "use-image-status",
  title: "useImageStatus",
  description: "Says whether a picture is loading, loaded or broken, on server-rendered pages too.",
  category: "hooks",
  keywords: [
    "image loaded",
    "onload",
    "image error",
    "broken image",
    "image fallback",
    "lazy image",
  ],
  imports: ["useImageStatus"],
  usage:
    'export function Portrait({ src }: { src: string }) {\n  const { status, ...image } = useImageStatus(src);\n\n  if (status === "error") return <p>This portrait can’t be shown.</p>;\n  return <img {...image} src={src} alt="Jo Doyle" />;\n}',
  clientUsage: true,
  examples: ["use-image-status-basic", "use-image-status-try-again"],
  exampleTitles: {
    "use-image-status-basic": "Words over a picture",
    "use-image-status-try-again": "A picture that fails",
  },
  notes: [
    {
      id: "own-picture",
      title: "It watches your own img",
      text: "The hook never loads a second copy to find out. So `srcSet`, `sizes`, `loading` and `crossOrigin` count as they stand on your element, and nothing is fetched twice. The same three props work on a framework's image component that passes them on to its img.",
    },
    {
      id: "before-react",
      title: "Pictures that were faster than React",
      text: "On a page from a server the picture is often there, or broken, before React runs, and its event is lost. The hook looks at the element as it takes it over. Keep the picture visible while it loads all the same: one that waits for `loaded` with an opacity of 0 is never seen by anybody whose browser runs no script.",
    },
    {
      id: "lazy",
      title: 'With loading="lazy"',
      text: "Such a picture stays `loading` until it comes near the window. Don't hide it with `display: none` meanwhile: the browser would then never fetch it.",
    },
    {
      id: "same-address",
      title: "The same address once more",
      text: "After an error the status stays until the address changes or another img takes the first one's place. To try the same address again, count the tries and give the count to the component that calls the hook, as its `key`.",
      code: "<Portrait key={tries} src={src} />",
    },
    {
      id: "own-handlers",
      title: "With handlers of your own",
      text: "Call both, or use `onStatusChange`:",
      code: "<img\n  {...image}\n  onLoad={(event) => {\n    image.onLoad(event);\n    measure(event.currentTarget);\n  }}\n  src={src}\n  alt={alt}\n/>",
    },
  ],
  signature:
    "useImageStatus(src: string | undefined, options?: UseImageStatusOptions): UseImageStatusReturn",
  parameters: {
    src: {
      type: "string | undefined",
      description:
        "The address you give the img. For an img with `srcSet` only, any text that changes with the picture.",
    },
    "options.onStatusChange": {
      type: "(status: ImageStatus) => void",
      description: "Called with every new status, but not with the first one.",
    },
  },
  returns: {
    type: "UseImageStatusReturn",
    description: "The status, and what goes on the img.",
    rows,
  },
  accessibility:
    "The hook says nothing aloud. What you show in place of a broken picture has to say what its `alt` said.",
} as const satisfies Item;
