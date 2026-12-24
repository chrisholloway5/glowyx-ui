import type { UseFileDropOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFileDropOptions> = {
  onFiles: {
    type: '(files: File[], details: { source: "drop" | "paste"; refused: File[] }) => void',
    description:
      "Called once for each drop or paste with the files that fit, and in refused with those that don't.",
  },
  accept: {
    type: "string",
    description: 'What fits, written as for an input: "image/*,.pdf". Without it, anything.',
  },
  multiple: {
    type: "boolean",
    default: "true",
    description: "false takes the first file that fits and refuses the rest.",
  },
  folders: {
    type: "boolean",
    default: "false",
    description: "Takes all files in dropped folders. Otherwise a folder is refused.",
  },
  paste: {
    type: "boolean",
    default: "false",
    description:
      'Takes files from the clipboard, while the focus is inside, or anywhere with "page".',
  },
  enabled: {
    type: "boolean",
    default: "true",
    description:
      "false takes nothing. A file that is dropped then still doesn't open in place of the page.",
  },
};

export default {
  kind: "hook",
  id: "use-file-drop",
  title: "useFileDrop",
  description: "Takes files that people drop on an element or paste, and nothing else.",
  category: "hooks",
  keywords: [
    "dropzone",
    "drag and drop files",
    "file upload",
    "paste image",
    "clipboard",
    "drop folder",
    "screenshot",
  ],
  imports: ["useFileDrop"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Attachments() {
  const [files, setFiles] = useState<File[]>([]);
  const area = useRef<HTMLDivElement>(null);
  const { over } = useFileDrop(area, {
    onFiles: (added) => setFiles([...files, ...added]),
  });

  return (
    <div ref={area} className={over ? "bg-primary/10 p-6" : "p-6"}>
      <label>
        Drop files here, or choose them:
        <input
          type="file"
          multiple
          onChange={(event) => setFiles([...files, ...(event.target.files ?? [])])}
        />
      </label>
      <p>{files.length} files</p>
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-file-drop-basic", "use-file-drop-page", "use-file-drop-paste"],
  exampleTitles: {
    "use-file-drop-basic": "Drop, or choose",
    "use-file-drop-page": "A drop anywhere on the page, folders too",
    "use-file-drop-paste": "A screenshot from the clipboard",
  },
  notes: [
    {
      id: "beside",
      title: "A drop beside the area",
      text: "Normally the browser opens a file that misses the area, and the page is gone with all that was typed in it. While the hook is mounted, such a drop does nothing, also while `enabled` is `false`. Dragged text, links and pictures from the page itself are left alone.",
    },
    {
      id: "fits",
      title: "Before they let go",
      text: "A browser only tells the types of files that are held, not their names. So `fits` is `false` when no file can fit, and `undefined` when that isn't clear: with an ending such as `.pdf` in `accept`, a folder, or files of both sorts. Show a refusal only for `false`.",
      code: "const wrong = over && fits === false;",
    },
    {
      id: "nested",
      title: "Areas inside each other",
      text: 'The innermost one takes the files, and `"page"` what nobody else took. A file input inside keeps what is dropped on it, and so does any element whose own handler calls `preventDefault`. So don\'t add such handlers to the area itself.',
    },
    {
      id: "paste",
      title: "What counts as a pasted file",
      text: "A table copied from a spreadsheet brings a picture of itself along. When there is text on the clipboard, the text wins, and the hook leaves the paste to the browser.",
    },
    {
      id: "folders",
      title: "Folders",
      text: "Their files come sorted by name, and `webkitRelativePath` says where each one was, as with a folder chosen in a dialog. Files that systems put there for themselves, such as `.DS_Store`, are left out. Reading takes a moment, so `onFiles` comes a little later.",
    },
    {
      id: "check",
      title: "More rules, and the server",
      text: "For sizes and doubles, pass the files on to `checkFiles`. All of it goes by names and types and is a help for people, not a protection: the server has to check again.",
    },
  ],
  signature:
    'useFileDrop(target: RefObject<Element | null> | "page", options: UseFileDropOptions): UseFileDropReturn',
  parameters: {
    target: {
      type: 'RefObject<Element | null> | "page"',
      description: 'The area, or "page" for a drop anywhere.',
    },
    "options.onFiles": options.onFiles,
    "options.accept": options.accept,
    "options.multiple": options.multiple,
    "options.folders": options.folders,
    "options.paste": options.paste,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "UseFileDropReturn",
    description: "What is held above the area at the moment.",
    rows: {
      over: {
        type: "boolean",
        description: "true while files are held above the area or something in it.",
      },
      fits: {
        type: "boolean | undefined",
        description:
          "true when all of them fit accept, false when none can, undefined when nobody can tell.",
      },
    },
  },
  accessibility:
    "Nobody can drop with a keyboard, and few can on a phone, so always offer a button that chooses files as well. Say what arrived and what was refused with `useAnnounce`, since the focus stays where it was.",
  size: {
    limit: 1900,
    why: "Beside the area it keeps a missed drop from leaving the page, finds the innermost of several areas, reads folders to their ends, and tells a copied table from a picture.",
  },
} as const satisfies Item;
