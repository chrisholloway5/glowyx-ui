import type { UseShrinkImagesOptions, UseShrinkImagesReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseShrinkImagesOptions> = {
  maxSide: {
    type: "number",
    default: "2048",
    description: "The longest side of a new picture, in pixels. None is made larger.",
  },
  quality: {
    type: "number",
    default: "0.8",
    description: "How well a new picture is kept, from 0 to 1.",
  },
  type: {
    type: '"image/jpeg" | "image/webp"',
    default: '"image/jpeg"',
    description:
      "What to write for a photo. Whatever may be transparent, such as a PNG, becomes WebP.",
  },
};

const rows: PropDocs<UseShrinkImagesReturn> = {
  shrink: {
    type: "(files: Iterable<File>, options?: { signal?: AbortSignal }) => Promise<ShrunkImage[]>",
    description:
      "Makes the pictures among the files smaller and gives all files back in the same order, each as { file, original, changed, error }. Rejects only when its signal is aborted, and then at once. The same function in every render.",
  },
  pending: {
    type: "boolean",
    description: "Whether it is at work.",
  },
  done: {
    type: "number",
    description: "How many files are ready, of all that it was given since it began. 0 at rest.",
  },
  total: {
    type: "number",
    description: "How many files there are. 0 at rest.",
  },
};

export default {
  kind: "hook",
  id: "use-shrink-images",
  title: "useShrinkImages",
  description: "Makes photos smaller in the browser before they are uploaded, one after the other.",
  category: "hooks",
  keywords: [
    "shrink images",
    "compress photos",
    "resize photos before upload",
    "image compression",
    "reduce photo size",
    "smaller uploads",
  ],
  imports: ["Button", "useFilePicker", "useShrinkImages"],
  usage: `export function AddPhotos({ onAdd }: { onAdd: (photos: File[]) => void }) {
  const { open } = useFilePicker({ accept: "image/*", multiple: true });
  const { shrink, pending, done, total } = useShrinkImages();

  return (
    <Button
      disabled={pending}
      focusableWhenDisabled
      onClick={async () => {
        const images = await shrink(await open());
        onAdd(images.map(({ file }) => file));
      }}
    >
      {pending ? \`\${done} of \${total} ready\` : "Add photos"}
    </Button>
  );
}`,
  clientUsage: true,
  examples: ["use-shrink-images-basic", "use-shrink-images-avatar"],
  exampleTitles: {
    "use-shrink-images-basic": "Photos before an upload",
    "use-shrink-images-avatar": "A small picture for a profile",
  },
  notes: [
    {
      id: "left-as-they-are",
      title: "Files that are left as they are",
      text: "Everything that isn't a picture, a GIF, an SVG, a WebP, PNG or AVIF that moves, and a picture whose new file wouldn't be smaller come back with `changed: false`. So does one that the browser can't read, such as a HEIC photo in Chrome, with the reason in `error`: the others go on. Your server therefore still has to check the size and the type of what it gets.",
    },
    {
      id: "what-is-lost",
      title: "What a new file doesn't have",
      text: "The picture stands upright, but what the camera wrote beside it is gone: the place, the date it was taken, the lens. That is mostly welcome for a picture on the web, and wrong for an archive of photos, which should keep the `original`. A transparent picture stays transparent, as it becomes WebP; Safari can't write that and makes a PNG of it, which is taken only when it is smaller.",
    },
    {
      id: "one-at-a-time",
      title: "One picture at a time",
      text: "A photo of 50 megapixels takes 200 MB of memory while it is open, so the files are done one after the other, and a second call waits for the first. `done` and `total` count both. When the component goes, the promise still settles, and the files that weren't reached come back as they are. The picture is made in the page itself, so the page may stand still for a moment at each one.",
    },
  ],
  signature: "useShrinkImages(options?: UseShrinkImagesOptions): UseShrinkImagesReturn",
  parameters: {
    "options.maxSide": options.maxSide,
    "options.quality": options.quality,
    "options.type": options.type,
  },
  returns: {
    type: "UseShrinkImagesReturn",
    description: "The function that makes files smaller, and how far it is.",
    rows,
  },
  accessibility:
    "Nothing is rendered. Show how many are ready as plain text, and say it in a status region once, when all are: a region that counts is read out at every step.",
} as const satisfies Item;
