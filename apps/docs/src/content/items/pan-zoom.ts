import type {
  PanZoomActions,
  PanZoomContentOwnProps,
  PanZoomControlsOwnProps,
  PanZoomMinimapOwnProps,
  PanZoomOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const frame: PropDocs<PanZoomOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: 'What is in it, such as "Plan of the ground floor". It names the frame.',
  },
  view: {
    type: "PanZoomView",
    description:
      "What shows, when you keep it yourself: x and y are the place of the content in the frame's middle, as parts of its width and height, and zoom is how large it is. Use it with onViewChange.",
  },
  defaultView: {
    type: "PanZoomView",
    default: "{ x: 0.5, y: 0.5, zoom: 1 }",
    description: "What shows first. By default the whole content.",
  },
  onViewChange: {
    type: "(view: PanZoomView) => void",
    description: "Called with every new view, at most once a frame.",
  },
  onViewCommitted: {
    type: "(view: PanZoomView) => void",
    description: "Called with the view that a movement ends with: the one to store.",
  },
  minZoom: { type: "number", default: "1", description: "The smallest zoom." },
  maxZoom: { type: "number", default: "8", description: "The largest zoom." },
  actualSize: {
    type: "boolean",
    default: "false",
    description:
      "What a zoom of 1 is: the whole content fitted into the frame, or with this its own size in px, for content with text and buttons in it.",
  },
  bounds: {
    type: '"cover" | "contain" | "none"',
    default: '"cover"',
    description:
      "How far it can be moved. cover leaves no empty room beside content that is larger than the frame. With contain an edge goes no further than the frame's middle. With none it goes anywhere.",
  },
  wheel: {
    type: '"with-ctrl" | "always" | "off"',
    default: '"with-ctrl"',
    description:
      "When the wheel zooms: with Ctrl or Command held, which is also what a pinch on a trackpad sends, always, or never.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It stands still for everybody. What actionsRef gives goes on working.",
  },
  labels: {
    type: "Partial<PanZoomLabels>",
    description:
      "The words, for another language: keys, controls, zoomIn, zoomOut, fit, enterFullscreen, exitFullscreen, left, right, up, down, hint and announcement.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the zoom level. Default: the visitor's.",
  },
  actionsRef: {
    type: "Ref<PanZoomActions>",
    description: "Gets the functions that move it from outside. They are in a table of their own.",
  },
};

const contentProps: PropDocs<PanZoomContentOwnProps> = {
  width: {
    type: "number",
    required: true,
    description: "The content's own width in px, such as a picture's.",
  },
  height: {
    type: "number",
    required: true,
    description: "Its height. The two give the content its shape.",
  },
};

const controls: PropDocs<PanZoomControlsOwnProps> = {
  parts: {
    type: '("in" | "level" | "out" | "fit" | "fullscreen" | "move")[]',
    default: '["in", "level", "out", "fit", "fullscreen", "move"]',
    description:
      "What is there, in this order. move is four arrows beside the others, which show while there is something to move.",
  },
  placement: {
    type: '"top-start" | "top-end" | "bottom-start" | "bottom-end"',
    default: '"bottom-end"',
    description: "The corner they stand in.",
  },
  children: { type: "ReactNode", description: "Buttons of your own, after the others." },
};

const minimap: PropDocs<PanZoomMinimapOwnProps> = {
  placement: {
    type: '"top-start" | "top-end" | "bottom-start" | "bottom-end"',
    default: '"top-start"',
    description: "The corner it stands in.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Its longer side: 96, 128 or 176px.",
  },
  children: {
    type: "ReactNode",
    description:
      "The content once more, as a small picture: the same img or SVG. Without it, only its shape.",
  },
};

const actions: PropDocs<PanZoomActions> = {
  showArea: {
    type: "(area: { x: number; y: number; width: number; height: number }) => void",
    description:
      "Shows a part of the content as large as it fits. All four are parts of the content's size, from 0 to 1.",
  },
  fit: { type: "() => void", description: "Shows the whole content." },
  fill: { type: "() => void", description: "Fills the frame with it, to the edges." },
  zoomBy: {
    type: "(factor: number, at?: { x: number; y: number }) => void",
    description:
      "Multiplies the zoom. The place at of the content, by default the frame's middle, stays where it is.",
  },
  zoomTo: {
    type: "(zoom: number, at?: { x: number; y: number }) => void",
    description: "Goes to a zoom, in the same way.",
  },
  panBy: {
    type: "(x: number, y: number) => void",
    description: "Moves it by so many px: panBy(100, 0) shows more of what is on the right.",
  },
};

export default {
  kind: "component",
  id: "pan-zoom",
  title: "Pan Zoom",
  description: "A frame in which a plan, a diagram or a large picture can be moved and enlarged.",
  category: "media",
  keywords: [
    "zoomable image",
    "floor plan",
    "diagram viewer",
    "map",
    "minimap",
    "pinch to zoom",
    "large picture",
  ],
  imports: ["PanZoom", "PanZoomContent", "PanZoomControls"],
  usage: `<PanZoom label="Plan of the ground floor">
  <PanZoomContent width={1600} height={1000}>
    <img src="/plan.png" alt="Six rooms round a hall" />
  </PanZoomContent>
  <PanZoomControls />
</PanZoom>`,
  examples: [
    "pan-zoom-plan",
    "pan-zoom-diagram",
    "pan-zoom-minimap",
    "pan-zoom-to-a-part",
    "pan-zoom-pins",
  ],
  exampleTitles: {
    "pan-zoom-plan": "A plan",
    "pan-zoom-diagram": "A diagram with links",
    "pan-zoom-minimap": "A very large picture",
    "pan-zoom-to-a-part": "A list that leads to a part",
    "pan-zoom-pins": "Pins that keep their size",
  },
  props: [
    { component: "PanZoom", rows: frame, inherits: renderNote("div") },
    { component: "PanZoomContent", rows: contentProps, inherits: renderNote("div") },
    { component: "PanZoomControls", rows: controls, inherits: renderNote("div") },
    { component: "PanZoomMinimap", rows: minimap, inherits: renderNote("div") },
    { component: "PanZoomActions", rows: actions },
  ],
  variants: {
    axes: {
      controls: ["full", "buttons", "none"],
      minimap: ["shown", "hidden"],
      bounds: ["cover", "contain", "none"],
    },
    except: [],
  },
  notes: [
    {
      id: "size",
      title: "Its size",
      text: "It is as wide as its parent and has the shape of its content, at least 16rem and at most three quarters of the window high. A class such as `h-96` or `aspect-video` on `PanZoom` gives it another, and the whole content is fitted into that. It is right in the page that a server sends, so nothing moves when the page wakes up.",
    },
    {
      id: "scrolling",
      title: "It lets the page scroll",
      text: 'A plain wheel scrolls the page, and the first time somebody tries to zoom that way a line says which key to hold. One finger scrolls past the content until it is enlarged, and two always zoom. With `wheel="always"` nobody can scroll the page with the pointer over it, so keep that for a frame that fills the window.',
    },
    {
      id: "under-the-buttons",
      title: "What lies under the buttons",
      text: 'They lie over a corner of the content, in a row where the frame is narrow or low. Leave some room there in your drawing, or choose another corner with `placement`. With `bounds="contain"` the content can be dragged out from under them.',
    },
    {
      id: "fixed-size",
      title: "Pins and names that don't grow",
      text: "Put them into `PanZoomContent`, place them in per cent, and mark them `data-fixed-size`. What stays on its place is the middle, or what `transform-origin` says: `origin-bottom` for a pin that points down. In an SVG mark a `g` inside the one that has the `transform`. For your own CSS the zoom is in `--glowyx-pan-zoom-level`.",
      code: '<span data-fixed-size="" className="absolute top-[40%] left-[25%] origin-bottom -translate-x-1/2 -translate-y-full">\n  You are here\n</span>',
    },
    {
      id: "actual-size",
      title: "Text and buttons in it",
      text: "A picture or an SVG is fitted into the frame, and 1 is the whole of it. For cards and other HTML that you place in px, set `actualSize`: 1 is then the size they are written in. Set `minZoom` below 1 as well, or a large diagram can't be shown whole.",
    },
    {
      id: "other-pieces",
      title: "Other pieces for pictures",
      text: "For a photo that opens over the page take Lightbox, and for a lens on a product picture Image Magnifier. `usePanZoom` does the moving alone, for a frame of your own.",
    },
    {
      id: "print",
      title: "On paper",
      text: "The whole content is printed, whatever part of it shows on the screen, and without the buttons: as wide as the paper, or three quarters as high.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes to the frame, then to the links inside, then to the buttons." },
    { keys: "Arrow keys", action: "Move the content, while it is larger than the frame." },
    { keys: "+ or −", action: "Zooms in or out." },
    { keys: "0", action: "Shows the whole content." },
  ],
  accessibility:
    "The frame is a group with the name in label, and says which keys it has. It takes them only while it has the focus itself, so a field inside it goes on working. A link inside that Tab reaches out of view is moved into it. The buttons do all that dragging and pinching do, and the zoom level is said when it has settled. The minimap is hidden from screen readers. What is drawn needs its own text: an alt, or a title in an SVG.",
  motion:
    "A zoom by a key, a button or a double press takes 200 ms, and none with reduced motion. What a hand moves follows it at once.",
  size: {
    limit: 5100,
    why: "The frame, its buttons with arrows and the whole screen, the line about the key and a minimap that can be dragged go by one view, and each of them draws only what it shows.",
  },
  variables: [
    {
      name: "--glowyx-pan-zoom-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corner.",
    },
    {
      name: "--glowyx-pan-zoom-max-height",
      default: "75svh",
      description: "The most height of a picture that is given as `src`.",
      part: "pan-zoom-shape",
    },
  ],
} as const satisfies Item;
