import type { MaskPainterCanvasOwnProps, MaskPainterOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const painter: PropDocs<MaskPainterOwnProps> = {
  src: {
    type: "string | Blob",
    description:
      "The picture: a File that somebody chose, or an address, also of another site. While it is empty, the picture is on its way. Another picture begins without a mask.",
  },
  alt: {
    type: "string",
    description: "What the picture shows, for people who don't see it.",
  },
  mask: {
    type: "string | Blob",
    description:
      "A mask to begin with, such as a model's proposal: white where it is marked, or see-through there. It is stretched to the picture's size. An address of another site has to allow yours to read it.",
  },
  onMaskError: {
    type: "(error: unknown) => void",
    description:
      "Called with an ImageExportError when mask can't be read. The painter then begins empty.",
  },
  tool: {
    type: '"brush" | "eraser" | "box"',
    description: "What is in the hand. Use with onToolChange to control it.",
  },
  defaultTool: {
    type: '"brush" | "eraser" | "box"',
    default: '"brush"',
    description: "The first tool, when you do not control it.",
  },
  onToolChange: { type: "(tool) => void", description: "Called when another tool is chosen." },
  brushSize: {
    type: "number",
    description:
      "How wide the brush and the eraser are, in pixels of the picture. Use with onBrushSizeChange to control it.",
  },
  defaultBrushSize: {
    type: "number",
    default: "a sixteenth of the shorter side",
    description: "The first size, when you do not control it.",
  },
  onBrushSizeChange: {
    type: "(size: number) => void",
    description: "Called with another size, by the slider or the keys [ and ].",
  },
  onMaskChange: {
    type: "(change: { empty, coverage }) => void",
    description:
      "Called after each stroke, and after everything else that changes the mask. empty says that nothing is marked, so that Send can wait; coverage is the marked share of the picture, from 0 to 1.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be painted." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "How high the picture gets at most, 16, 24 or 36rem, and how large the tools are.",
  },
  labels: {
    type: "Partial<MaskPainterLabels>",
    description:
      "Every word of it, for another language: canvas, brushHint, boxHint, tools, brush, eraser, box, brushSize, pixels, undo, redo, more, selectAll, invert, clear, zoomIn, zoomOut, fit, coverage, boxAt, loading and error. Those with a number are functions.",
  },
  actionsRef: {
    type: "Ref<MaskPainterHandle>",
    description: "What can be done from outside: toBlob, undo, redo, clear, fill and invert.",
  },
  children: {
    type: "ReactNode",
    default: "MaskPainterCanvas and MaskPainterTools",
    description: "The parts in your own order, with tools of yours between them.",
  },
};

const canvas: PropDocs<MaskPainterCanvasOwnProps> = {
  errorAction: {
    type: "ReactNode",
    description:
      "What to offer in place of a picture that can't be shown, such as a button to choose another.",
  },
};

export default {
  kind: "component",
  id: "mask-painter",
  title: "Mask Painter",
  description: "Paint over the part of a picture that should be made anew, and get the mask.",
  category: "ai",
  keywords: ["inpainting", "image edit", "brush", "eraser", "segment", "generative fill", "canvas"],
  imports: ["MaskPainter", "MaskPainterCanvas", "MaskPainterTools", "useMaskPainter"],
  usage: `export function Replace({ picture }: { picture: string }) {
  return (
    <MaskPainter src={picture} alt="The picture you chose">
      <MaskPainterCanvas />
      <MaskPainterTools />
      <SendButton />
    </MaskPainter>
  );
}

function SendButton() {
  const { empty, toBlob } = useMaskPainter();

  async function send() {
    // White where somebody painted, black elsewhere, in the picture's own size.
    const mask = await toBlob();
    const data = new FormData();
    data.set("mask", mask.blob, "mask.png");
    await fetch("/api/edit", { method: "POST", body: data });
  }

  return <button type="button" disabled={empty} onClick={send}>Replace it</button>;
}`,
  clientUsage: true,
  examples: [
    "mask-painter-basic",
    "mask-painter-with-a-prompt",
    "mask-painter-start-from-a-mask",
    "mask-painter-own-tools",
  ],
  exampleTitles: {
    "mask-painter-basic": "Paint over the lamp",
    "mask-painter-with-a-prompt": "Mask and words together",
    "mask-painter-start-from-a-mask": "A proposal to correct",
    "mask-painter-own-tools": "Tools of your own",
  },
  props: [
    { component: "MaskPainter", rows: painter, inherits: renderNote("div") },
    { component: "MaskPainterCanvas", rows: canvas, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      tool: ["brush", "eraser", "box"],
      size: ["sm", "md", "lg"],
      state: ["empty", "painted", "disabled", "loading", "error"],
    },
    except: [
      {
        when: { state: ["disabled", "loading", "error"], tool: ["eraser", "box"] },
        why: "Without anything to paint on, the tool only shows in the row of tools.",
      },
    ],
  },
  notes: [
    {
      id: "file",
      title: "The mask",
      text: '`toBlob` gives a PNG with exactly the picture\'s pixels, whatever the zoom and the screen, and with hard edges: a mask that is a pixel off, or half the size, is why such edits show seams. Models don\'t agree on what a mask looks like, so say it: `marked: "white"` on black is the default, `"black"` on white is its reverse, and `"transparent"` leaves holes in black. A picture with more than 16 million pixels is more than some phones can draw; then the mask is smaller in the same shape, and `reduced` is true.',
      code: 'const { blob, width, height, reduced } = await painter.current.toBlob({\n  marked: "transparent",\n});',
    },
    {
      id: "other-sites",
      title: "Pictures of other sites",
      text: "The picture is only shown and never read, so it needs no permission of the site it comes from. Only the `mask` you begin with is read: one of another site has to send `Access-Control-Allow-Origin`.",
    },
    {
      id: "steps",
      title: "Undo",
      text: "Every stroke is kept as a line and drawn again, so nothing is lost by going back and forth, and there is no limit to it. Select all, Invert and Clear are steps like any other. Ctrl+Z works while the focus is on the picture or its tools.",
    },
    {
      id: "own-tools",
      title: "Tools of your own",
      text: "`useMaskPainter` works in every component inside. It has the tool, the brush's size, `coverage`, `canUndo` and everything of `actionsRef`, beside `zoomIn`, `zoomOut` and `fit`. Pass `MaskPainterCanvas` and your tools as children, in any order.",
    },
  ],
  keyboard: [
    {
      keys: "Arrow keys",
      action:
        "With the box, move it over the picture. With the other tools, move a picture that is enlarged.",
    },
    { keys: "Shift + Arrow keys", action: "Change the size of the box." },
    { keys: "Enter", action: "Marks what is in the box." },
    { keys: "Delete or Backspace", action: "Unmarks what is in the box." },
    { keys: "Escape", action: "Breaks off a stroke, or puts the box away." },
    { keys: "[ or ]", action: "Make the brush smaller or larger." },
    { keys: "+, - or 0", action: "Zoom in, zoom out, or show the whole picture." },
    { keys: "Space", action: "While it is held, the mouse moves an enlarged picture." },
    {
      keys: "Ctrl or Command + Z",
      action: "Undoes the last step. With Shift, or Ctrl + Y, it comes back.",
    },
  ],
  accessibility:
    "Whoever can't paint uses the box with the keys, or Select all and Invert. The place and the size of the box are said while it moves, and how much of the picture is marked after every change: “About 12% of the picture is marked”. The marked part has a black and white outline beside its colour, and the brush is a black and white ring, so both show on any picture. The tools are toggle buttons, and the slider says its value in pixels. What the picture shows is only as clear as your `alt`.",
  motion:
    "The outline of the marked part moves for five seconds after a change, then rests. With reduced motion it doesn't move, and zooming doesn't glide.",
  size: {
    limit: 7300,
    why: "A brush, an eraser and a box, each by mouse, pen, fingers and keys, with the row of tools, the menu and a hook for tools of your own.",
  },
  variables: [
    {
      name: "--glowyx-mask-painter-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the picture.",
      part: "mask-painter-canvas",
    },
    {
      name: "--glowyx-mask-painter-bar-radius",
      type: "radius",
      default: "1.5rem",
      description: "The corner of the bar with the tools.",
      part: "mask-painter-tools",
    },
  ],
} as const satisfies Item;
