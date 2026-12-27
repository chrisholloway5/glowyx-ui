import type { FileTypeIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const fileTypeIconProps: PropDocs<FileTypeIconOwnProps> = {
  name: {
    type: "string",
    description:
      "The file's name. Its ending tells the kind and is written on the sheet. A path or an address with a query works too.",
  },
  type: {
    type: "string",
    description:
      "The file's MIME type, such as the type of a File. It counts more than the ending, unless it is empty or says nothing, as application/octet-stream does.",
  },
  kind: {
    type: '"document" | "sheet" | "slides" | "pdf" | "image" | "video" | "audio" | "archive" | "code" | "data" | "font" | "model" | "text" | "folder" | "other"',
    default: "from name and type",
    description: "The kind, set by hand. A folder is best named this way.",
  },
  variant: {
    type: '"sheet" | "tile" | "line"',
    default: '"sheet"',
    description:
      "A sheet with a folded corner, a sign on a tinted square, or a line icon in the colour of the text around it, for dense tables.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "20, 32 or 48px. They grow with the text.",
  },
  showExtension: {
    type: "boolean",
    default: "true",
    description:
      "Whether the name's ending is written on it. The size sm, a folder and a line icon have no room for it.",
  },
  label: {
    type: "string",
    description:
      "The icon's name, for one without the file's name beside it. Without it, screen readers pass over the icon.",
  },
};

export default {
  kind: "component",
  id: "file-type-icon",
  title: "File Type Icon",
  description: "A sheet that shows what kind of file something is.",
  category: "data-display",
  keywords: ["file icon", "document icon", "extension", "attachment", "mime type", "folder", "pdf"],
  imports: ["FileTypeIcon"],
  usage:
    'export function Attachment({ file }: { file: File }) {\n  return (\n    <span className="flex items-center gap-3">\n      <FileTypeIcon name={file.name} type={file.type} />\n      <span className="wrap-anywhere min-w-0">{file.name}</span>\n    </span>\n  );\n}',
  examples: [
    "file-type-icon-basic",
    "file-type-icon-file-list",
    "file-type-icon-unknown",
    "file-type-icon-in-a-table",
  ],
  exampleTitles: { "file-type-icon-unknown": "Endings nobody has heard of" },
  notes: [
    {
      id: "endings",
      title: "Which endings it shows",
      text: "At most four letters fit. A longer ending, such as `woff2`, is left out, because half of it would be another ending. An ending it doesn't know is written on a grey sheet. A name that begins with its only dot, such as `.gitignore`, has none, and neither has one that ends in a number.",
    },
    {
      id: "kind",
      title: "The kind in your own code",
      text: "`fileKind` gives the same answer as a word, to sort files or to choose a preview. It believes the name and the type, so check what is inside a file on the server.",
      code: 'fileKind("prices.xlsx"); // "sheet"',
    },
    {
      id: "colours",
      title: "Colours",
      text: "They come from the theme's five chart colours, so some kinds share one. The sign tells them apart.",
    },
  ],
  props: [
    {
      component: "FileTypeIcon",
      rows: fileTypeIconProps,
      inherits: {
        text: "Also takes className, a ref and any attribute of an svg, but no children. All of them on",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/svg",
      },
    },
  ],
  variants: {
    axes: {
      kind: [
        "document",
        "sheet",
        "slides",
        "pdf",
        "image",
        "video",
        "audio",
        "archive",
        "code",
        "data",
        "font",
        "model",
        "text",
        "folder",
        "other",
      ],
      variant: ["sheet", "tile", "line"],
      size: ["sm", "md", "lg"],
      extension: ["shown", "hidden"],
    },
    except: [
      {
        when: { size: ["sm"], extension: ["shown"] },
        why: "At 20px nobody could read it.",
      },
      {
        when: { variant: ["line"], extension: ["shown"] },
        why: "A line icon has no band for it.",
      },
      { when: { kind: ["folder"], extension: ["shown"] }, why: "A folder has no ending." },
    ],
  },
  accessibility:
    "Hidden from screen readers, since the file's name beside it has the ending. Alone it needs a label. Each kind has a sign of its own, so the colour is never the only difference. The letters keep 4.5:1, light and dark. In forced colours the sheet is an outline.",
  variables: [
    {
      name: "--glowyx-file-type-icon-size",
      default: "2rem",
      description: "How large it is.",
    },
  ],
} as const satisfies Item;
