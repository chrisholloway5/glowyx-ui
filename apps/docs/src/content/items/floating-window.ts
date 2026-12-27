import type {
  FloatingWindowContentProps,
  FloatingWindowControlsOwnProps,
  FloatingWindowGroupProps,
  FloatingWindowProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootRows: PropDocs<
  Omit<
    FloatingWindowProps,
    "children" | "handle" | "triggerId" | "defaultTriggerId" | "actionsRef" | "onOpenChangeComplete"
  >
> = {
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at first. It then leaves the focus where it is.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  initialPlacement: {
    type: '"center" | "top-left" | "top-right" | "bottom-left" | "bottom-right"',
    default: '"center"',
    description:
      "Where it opens, and stays until somebody moves it. Left and right are the same in every language.",
  },
  position: {
    type: "{ x: number; y: number }",
    description:
      "Where it stands, in px from the left and the upper edge of its room. Use with onPositionChange to control it.",
  },
  defaultPosition: {
    type: "{ x: number; y: number }",
    description: "Where it stands at first, in place of initialPlacement.",
  },
  onPositionChange: {
    type: "(position: { x: number; y: number }) => void",
    description: "Called at the end of a move.",
  },
  onMove: {
    type: "(position: { x: number; y: number }) => void",
    description: "Called for each step of a move, at most once a frame.",
  },
  size: {
    type: "{ width: number; height: number }",
    description: "How large it is, in px. Use with onSizeChange to control it.",
  },
  defaultSize: {
    type: "{ width: number; height: number }",
    default: "{ width: 360, height: 320 }",
    description: "How large it is at first. With less room it is smaller.",
  },
  onSizeChange: {
    type: "(size: { width: number; height: number }) => void",
    description: "Called when somebody has made it larger or smaller.",
  },
  minSize: {
    type: "{ width?: number; height?: number }",
    default: "{ width: 240, height: 160 }",
    description: "The smallest that people can make it.",
  },
  maxSize: {
    type: "{ width?: number; height?: number }",
    description: "The largest that people can make it. Without it, as large as its room.",
  },
  stage: {
    type: '"normal" | "minimized" | "maximized"',
    description:
      "minimized shows its head only, maximized fills the room. Use with onStageChange to control it.",
  },
  defaultStage: {
    type: '"normal" | "minimized" | "maximized"',
    default: '"normal"',
    description: "Its stage at first.",
  },
  onStageChange: {
    type: "(stage) => void",
    description: "Called when somebody folds it, fills the room with it, or takes that back.",
  },
  draggable: {
    type: "boolean",
    default: "true",
    description: "Whether people can move it.",
  },
  resizable: {
    type: 'boolean | "both" | "width" | "height"',
    default: "true",
    description: "Which way people can make it larger and smaller.",
  },
  bounds: {
    type: '"viewport" | RefObject<HTMLElement | null>',
    default: '"viewport"',
    description:
      "Its room: the browser's window, or an element of yours that has position: relative.",
  },
  rememberAs: {
    type: "string",
    description:
      "Keeps place, size and stage in this browser under this key, until the next visit too.",
  },
  form: {
    type: '"auto" | "window" | "sheet"',
    default: '"auto"',
    description:
      "auto is a sheet at the lower edge while the browser is narrower than 40rem. A sheet can be folded and filled, but not moved.",
  },
  labels: {
    type: "Partial<FloatingWindowLabels>",
    description: "The words of its buttons, its menu and its edges, to translate them.",
  },
};

const contentRows: PropDocs<
  Pick<FloatingWindowContentProps, "keepMounted" | "initialFocus" | "finalFocus" | "container">
> = {
  keepMounted: {
    type: "boolean",
    default: "false",
    description: "Leaves what is in it in the page while it is closed, as for a call.",
  },
  initialFocus: {
    type: "boolean | RefObject | function",
    description: "What gets the focus when it opens. Without it, the window itself.",
  },
  finalFocus: {
    type: "boolean | RefObject | function",
    description: "What gets the focus when it closes. Without it, the trigger.",
  },
  container: containerRow("the window"),
};

const controlRows: PropDocs<FloatingWindowControlsOwnProps> = {
  actions: {
    type: '("move" | "minimize" | "maximize" | "close")[]',
    default: "all four",
    description: "Which buttons there are. Leave a way to close it.",
  },
};

const groupRows: PropDocs<FloatingWindowGroupProps> = {
  actionsRef: {
    type: "Ref<{ cascade: () => void }>",
    description:
      "Gets cascade(), which puts the open windows on top of each other in steps, so that each head is seen.",
  },
  children: { type: "ReactNode", description: "The windows, and anything around them." },
};

export default {
  kind: "component",
  id: "floating-window",
  title: "Floating Window",
  description: "A window over the page that can be moved, resized and folded, while work goes on.",
  category: "overlays",
  keywords: [
    "draggable dialog",
    "movable window",
    "resizable window",
    "non-modal",
    "palette",
    "picture in picture",
  ],
  imports: [
    "Button",
    "FloatingWindow",
    "FloatingWindowBody",
    "FloatingWindowContent",
    "FloatingWindowControls",
    "FloatingWindowHeader",
    "FloatingWindowTitle",
    "FloatingWindowTrigger",
  ],
  usage:
    'export function Notes() {\n  return (\n    <FloatingWindow initialPlacement="bottom-right">\n      <FloatingWindowTrigger render={<Button>Notes</Button>} />\n      <FloatingWindowContent>\n        <FloatingWindowHeader>\n          <FloatingWindowTitle>Notes</FloatingWindowTitle>\n          <FloatingWindowControls />\n        </FloatingWindowHeader>\n        <FloatingWindowBody>Ask about the second invoice.</FloatingWindowBody>\n      </FloatingWindowContent>\n    </FloatingWindow>\n  );\n}',
  size: {
    limit: 7500,
    why: "Moving, sizing, folding, the order of several, the keys for each of them and the sheet of a phone are all in the one component.",
  },
  examples: [
    "floating-window-notes",
    "floating-window-group",
    "floating-window-bounded",
    "floating-window-call",
    "floating-window-remembered",
  ],
  picture: { example: "floating-window-call" },
  exampleTitles: {
    "floating-window-notes": "Notes beside a form",
    "floating-window-group": "Three that overlap, put in order",
    "floating-window-bounded": "Inside a canvas",
    "floating-window-call": "A call, folded and filled",
    "floating-window-remembered": "Where it was the last time",
  },
  notes: [
    {
      id: "in-reach",
      title: "Always in reach",
      text: "All of a window stays in its room. When the browser gets smaller, on another screen or after a rotation it comes back into view, and goes to where people had put it once there is room again. Only the head moves it: text in the body can be marked, and a press on a button is only that.",
    },
    {
      id: "several",
      title: "Several windows",
      text: "A press on a window or the focus in it brings it to the front of all that are open, in a FloatingWindowGroup or not. Its element doesn't move in the page for that, so a video in it plays on. Dialogs, menus and toasts stand above every window.",
    },
    {
      id: "phones",
      title: "On a phone",
      text: "Below 40rem it is a sheet at the lower edge, over a page that can still be used. It is the same element, so nothing in it is lost when somebody turns the phone. For a sheet with several heights that is swiped away, take Bottom Sheet.",
    },
    {
      id: "room",
      title: "In a part of the page",
      text: "Give `bounds` the ref of an element with `position: relative`, and `overflow: hidden` if it should cut the shadow. The window is then drawn in that element, and scrolls with it.",
      code: '<div ref={canvas} className="relative h-96 overflow-hidden">\n  <FloatingWindow bounds={canvas}>…</FloatingWindow>\n</div>',
    },
  ],
  props: [
    {
      component: "FloatingWindow",
      rows: rootRows,
      inherits: everyPropOf("dialog", "Base UI Dialog.Root"),
    },
    {
      component: "FloatingWindowContent",
      rows: contentRows,
      inherits: everyPropOf("dialog", "Base UI Dialog.Popup"),
    },
    { component: "FloatingWindowControls", rows: controlRows, inherits: renderNote("div") },
    { component: "FloatingWindowGroup", rows: groupRows },
  ],
  variants: {
    axes: {
      form: ["window", "sheet"],
      stage: ["normal", "minimized", "maximized"],
      resizable: ["both", "none"],
      state: ["front", "behind"],
    },
    except: [
      {
        when: { form: ["sheet"], resizable: ["none"] },
        why: "A sheet has the width of its room, and its height goes by the stage.",
      },
      {
        when: { stage: ["minimized", "maximized"], resizable: ["none"] },
        why: "Only a window in its normal stage can be resized.",
      },
      {
        when: { form: ["sheet"], state: ["behind"] },
        why: "A sheet lies over the whole width, so nobody sees one behind it.",
      },
    ],
  },
  keyboard: [
    {
      keys: "F6, Shift + F6",
      action: "From the page into the first window, on to the next, and back.",
    },
    { keys: "Tab", action: "Through the head, what is in the window, and its edges." },
    { keys: "Escape", action: "Closes the window that has the focus." },
    {
      keys: "Arrow keys",
      action:
        "After Move with the arrow keys in the menu: move it by 16px, with Shift by 64px. Enter ends, Escape takes it back.",
    },
    {
      keys: "Arrow keys",
      action: "On an edge: make it wider, narrower, higher or lower by 16px, with Shift by 80px.",
    },
    { keys: "Home, End", action: "On an edge: the smallest and the largest size." },
  ],
  accessibility:
    "A dialog that isn't modal, named by its title. All that dragging does goes without it: a menu in the head has the corners, the centre and the arrow keys, and the edges are separators with a name and a value in pixels. Focus goes to the window when it opens and back to the trigger when it closes. A window that is open from the start doesn't take it.",
  motion: "It fades in and out and grows a little. With reduced motion it is simply there.",
  variables: [
    {
      name: "--glowyx-floating-window-radius",
      type: "radius",
      default: "1rem",
      description: "The corner of a window. As a sheet on a phone it has corners of its own.",
      part: "floating-window-content",
    },
    {
      name: "--glowyx-floating-window-bar-height",
      default: "2.75rem",
      description: "The least height of the bar that moves it.",
      part: "floating-window-header",
    },
  ],
} as const satisfies Item;
