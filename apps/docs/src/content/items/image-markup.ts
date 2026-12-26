import type {
  ImageMarkupCanvasOwnProps,
  ImageMarkupOwnProps,
  ImageMarkupToolbarOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const markup: PropDocs<ImageMarkupOwnProps> = {
  src: {
    type: "string | Blob",
    description:
      "The picture: a file that somebody chose, or an address. While it is empty, the picture is on its way. Another one keeps the marks, so give the markup a key of its own for each picture.",
  },
  label: {
    type: "string",
    description: "What the picture shows, such as “Screenshot of the checkout”.",
  },
  marks: {
    type: "readonly ImageMark[]",
    description:
      "The marks, the first at the bottom. Use with onMarksChange to control them. Other marks than the last ones it told you begin anew, with nothing to undo.",
  },
  defaultMarks: {
    type: "readonly ImageMark[]",
    default: "[]",
    description: "The first marks, when you do not control them.",
  },
  onMarksChange: {
    type: "(marks: readonly ImageMark[]) => void",
    description: "Called after each step. A whole drag is one.",
  },
  tool: {
    type: '"select" | "arrow" | "box" | "pen" | "text" | "number" | "redact"',
    description: "The current tool. Use with onToolChange to control it.",
  },
  defaultTool: {
    type: '"select" | "arrow" | "box" | "pen" | "text" | "number" | "redact"',
    default: "the first that draws",
    description: "The first tool, when you do not control it.",
  },
  onToolChange: { type: "(tool) => void", description: "Called when another tool is chosen." },
  tools: {
    type: "readonly ImageMarkupTool[]",
    default: "all seven",
    description: "Which tools there are, in this order.",
  },
  colors: {
    type: "readonly { color: string; label: string }[]",
    default: "Orange, Blue, Yellow and Teal",
    description:
      "What one can mark with: the name of a colour token, such as chart-1, and what people call it. With one or none there is nothing to choose.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the picture and its marks, and nothing to change them.",
  },
  width: {
    type: "number",
    default: "the picture's own",
    description:
      "The width in pixels that the marks count in. With both, the room is kept and stored marks are there before the picture has loaded.",
  },
  height: {
    type: "number",
    default: "the picture's own",
    description: "The same, from top to bottom.",
  },
  labels: {
    type: "Partial<ImageMarkupLabels>",
    description:
      "Every word of it, for another language: tools, colors, tool, undo, redo, remove, marks, mark, textField, hint, penHint, removed, undone, redone, loading and error. mark and removed are functions.",
  },
  actionsRef: {
    type: "Ref<ImageMarkupActions>",
    description: "getFile, undo and redo, for a button outside of the markup.",
  },
};

const toolbar: PropDocs<ImageMarkupToolbarOwnProps> = {
  children: { type: "ReactNode", description: "Buttons of your own, at the end." },
};

const canvas: PropDocs<ImageMarkupCanvasOwnProps> = {
  errorAction: {
    type: "ReactNode",
    description:
      "What to offer in place of a picture that can't be shown, such as a button to choose another.",
  },
};

export default {
  kind: "component",
  id: "image-markup",
  title: "Image Markup",
  description: "Draws arrows, boxes, text and black bars on a screenshot before it is sent.",
  category: "media",
  keywords: ["annotate", "annotation", "screenshot", "redact", "censor", "draw", "bug report"],
  imports: ["ImageMarkup", "ImageMarkupCanvas", "ImageMarkupToolbar", "useImageMarkup"],
  usage: `export function Report({ screenshot }: { screenshot: File }) {
  return (
    <ImageMarkup src={screenshot} label="Your screenshot">
      <ImageMarkupToolbar />
      <ImageMarkupCanvas />
      <SendButton />
    </ImageMarkup>
  );
}

function SendButton() {
  const { getFile } = useImageMarkup();

  async function send() {
    const data = new FormData();
    data.set("screenshot", await getFile());
    await fetch("/api/reports", { method: "POST", body: data });
  }

  return <button type="button" onClick={send}>Send</button>;
}`,
  clientUsage: true,
  examples: ["image-markup-bug-report", "image-markup-redact", "image-markup-read-only"],
  exampleTitles: {
    "image-markup-bug-report": "A marked screenshot",
    "image-markup-redact": "Hide a name before sending",
    "image-markup-read-only": "Notes on a photo",
  },
  props: [
    { component: "ImageMarkup", rows: markup, inherits: renderNote("div") },
    { component: "ImageMarkupToolbar", rows: toolbar, inherits: renderNote("div") },
    { component: "ImageMarkupCanvas", rows: canvas, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      tool: ["select", "arrow", "box", "pen", "text", "number", "redact"],
      state: ["editing", "readonly"],
    },
    except: [
      {
        when: {
          state: ["readonly"],
          tool: ["arrow", "box", "pen", "text", "number", "redact"],
        },
        why: "Without tools every one of them looks the same.",
      },
    ],
  },
  notes: [
    {
      id: "hiding",
      title: "What a black bar hides",
      text: "Only the file from `getFile` hides anything: there the bar is in the pixels, and what was under it is gone. The picture and its marks stored apart protect nothing, as whoever gets both can take the bar away. So send that file, and never the original. The bar is solid because a blur can be undone.",
    },
    {
      id: "file",
      title: "The file",
      text: "`getFile` paints the marks into the picture itself, not into what is on the screen, so it keeps its pixels, up to 16 million of them. It is a PNG unless you pass another `type`, with a `quality` for WebP and JPEG. What a camera wrote into the original, such as the place, isn't carried over. When it can't make a file, it rejects with an `ImageExportError`, whose `reason` says why.",
    },
    {
      id: "other-sites",
      title: "Pictures from another site",
      text: "They can be marked, but only read when that site sends `Access-Control-Allow-Origin`. Without it `getFile` rejects with the reason `cross-origin`. Store the marks then, or fetch the picture through your own server.",
    },
    {
      id: "marks",
      title: "Storing the marks",
      text: "An `ImageMark` is plain data that counts in the picture's own pixels, so it is the same at every width. Save it as JSON and show it again with `readOnly`, or lay the lighter `ImageMarks` over a picture of your own. Numbers have no text: they count on, and close up when one is deleted.",
      code: '[\n  { "id": "1", "type": "arrow", "x": 640, "y": 480, "width": -100, "height": -120, "color": "chart-1" },\n  { "id": "2", "type": "text", "x": 80, "y": 40, "width": 0, "height": 0, "color": "chart-2", "text": "Too small" }\n]',
    },
    {
      id: "colors",
      title: "Names of the colours",
      text: "The names Orange, Blue, Yellow and Teal fit the first theme. When yours has other chart colours, pass `colors` with names that fit them.",
    },
    {
      id: "own-controls",
      title: "Tools of your own",
      text: "`useImageMarkup` works in every component inside. It has the marks, the tool, the colour and the chosen mark with the functions that change them, and `undo`, `redo` and `remove`. For a button outside, such as the one that submits a form, pass a ref as `actionsRef`.",
    },
  ],
  keyboard: [
    {
      keys: "Enter",
      action: "In the drawing, puts a mark in the middle. On a text, writes on in it.",
    },
    { keys: "Tab", action: "Goes from the drawing to each of its marks." },
    { keys: "Arrow keys", action: "Move the mark, or the picture while it is enlarged." },
    { keys: "Shift + Arrow keys", action: "Change the mark's size." },
    { keys: "Delete or Backspace", action: "Takes the mark away." },
    { keys: "Ctrl or Command + Z", action: "Takes a step back. With Shift, goes forward again." },
    {
      keys: "V, A, B, P, T, N or R",
      action:
        "In the drawing, choose the tool: select, arrow, box, pen, text, number or black bar.",
    },
    { keys: "+ or -", action: "In the drawing, enlarge the picture, or make it smaller." },
    { keys: "Escape", action: "Breaks off a drag, ends the typing, or leaves the mark." },
  ],
  accessibility:
    "The tools are two groups of toggle buttons with one Tab stop each. Every mark is a button in a list, called for example “Arrow 2, points to the lower right”, and gets the focus once it is drawn. Deleting, undo and redo are announced. Only the pen needs a hand; everything else can be placed, moved and resized by keys. The light edge of each mark shows on any ground, so its colour is never the only sign. With `readOnly` the marks are read out as one picture: say in the text beside it what matters.",
  motion: "Nothing moves by itself. Zooming with the keys is at once with reduced motion.",
  size: {
    limit: 8000,
    why: "Six kinds of marks to draw, move and resize by hand, finger and key, a field for text, the steps back and the file are one job here. Apps that don't import it don't carry it.",
  },
  variables: [
    {
      name: "--glowyx-image-markup-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the picture.",
      part: "image-markup-canvas",
    },
    {
      name: "--glowyx-image-markup-max-height",
      default: "70svh",
      description: "The most height of the picture.",
      part: "image-markup-canvas",
    },
  ],
} as const satisfies Item;
