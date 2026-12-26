import type { BottomSheetContentProps, BottomSheetHandleProps, BottomSheetProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, everyPropOf, renderNote } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const rootProps: PropDocs<
  Pick<
    BottomSheetProps,
    | "snapPoints"
    | "defaultSnapPoint"
    | "snapPoint"
    | "onSnapPointChange"
    | "sequential"
    | "dismissible"
    | "modal"
    | "open"
    | "defaultOpen"
    | "onOpenChange"
  >
> = {
  snapPoints: {
    type: "(number | string)[]",
    description:
      'The heights it rests at: shares of the screen from 0 to 1, pixels above 1, or texts such as "20rem". Without them it has one height, that of its content.',
  },
  defaultSnapPoint: {
    type: "number | string",
    description: "The height it opens at. Without it, the lowest.",
  },
  snapPoint: {
    type: "number | string",
    description: "The height it stands at. Use with onSnapPointChange to control it.",
  },
  onSnapPointChange: {
    type: "(snapPoint: number | string, details) => void",
    description:
      'Called with the new height. details.reason is "handle", "focus" or one of Base UI\'s, and details.cancel() leaves it as it is.',
  },
  sequential: {
    type: "boolean",
    default: "false",
    description: "Stops at each height on the way, however fast the flick.",
  },
  dismissible: {
    type: "boolean",
    default: "true",
    description:
      "false keeps it open on a swipe, on Escape and on a press outside. Only a BottomSheetClose closes it then.",
  },
  modal: {
    type: 'boolean | "trap-focus"',
    default: "true",
    description:
      'false leaves the page behind in use, as over a map. A press on the page doesn\'t close the sheet then. "trap-focus" keeps the focus in the sheet, but lets the page scroll.',
  },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
};

const contentProps: PropDocs<
  Pick<BottomSheetContentProps, "width" | "showHandle" | "handleLabels" | "container">
> = {
  width: {
    type: '"md" | "full"',
    default: '"md"',
    description: "md keeps it 40rem wide in the middle of a wide screen, full goes edge to edge.",
  },
  showHandle: {
    type: "boolean",
    default: "true",
    description:
      "Shows the handle at the top. Leave it on with several heights: without it only a swipe changes them.",
  },
  handleLabels: {
    type: "Partial<BottomSheetHandleLabels>",
    description: "The words of the handle, for your language. See BottomSheetHandle.",
  },
  container: containerRow("the sheet"),
};

const handleProps: PropDocs<Pick<BottomSheetHandleProps, "labels">> = {
  labels: {
    type: "Partial<BottomSheetHandleLabels>",
    description:
      'handle(height) names it ("Half open, change height"), height(height) is said after a change ("Half open"), and close names it in a sheet with one height ("Close"). height has index, count and percent.',
  },
};

export default {
  kind: "component",
  id: "bottom-sheet",
  title: "Bottom Sheet",
  description: "A panel from the bottom that rests at several heights and follows the finger.",
  category: "overlays",
  keywords: ["sheet", "snap points", "action sheet", "drag handle", "map panel", "mobile dialog"],
  imports: [
    "BottomSheet",
    "BottomSheetBody",
    "BottomSheetContent",
    "BottomSheetHeader",
    "BottomSheetTitle",
    "BottomSheetTrigger",
    "Button",
  ],
  usage:
    'export function StopsSheet() {\n  return (\n    <BottomSheet snapPoints={[0.5, 1]}>\n      <BottomSheetTrigger render={<Button variant="outline" />}>Show all stops</BottomSheetTrigger>\n      <BottomSheetContent>\n        <BottomSheetHeader>\n          <BottomSheetTitle>Line 4</BottomSheetTitle>\n        </BottomSheetHeader>\n        <BottomSheetBody>Harbour, Fish market, Old lighthouse.</BottomSheetBody>\n      </BottomSheetContent>\n    </BottomSheet>\n  );\n}',
  examples: [
    "bottom-sheet-basic",
    "bottom-sheet-heights",
    "bottom-sheet-form",
    "bottom-sheet-over-a-map",
    "bottom-sheet-nested",
  ],
  notes: [
    {
      id: "heights",
      title: "The heights",
      text: "A sheet is never higher than its content or its highest point, so three heights over a short text become one or two, and with `[0.25, 0.5]` a long text scrolls at half the screen. `1` means the whole height it can have, which leaves a strip of the page. Below the highest height the body doesn't scroll: the first pull makes the sheet higher.",
    },
    {
      id: "map",
      title: "Over a map",
      text: 'Set `modal={false}` and give the lowest height in rem, such as `"6rem"`, so that the title is always in sight, also with a larger text size. The page behind can be used, and gets darker only as the sheet goes up.',
    },
    {
      id: "keep-open",
      title: "Don't lose what was typed",
      text: "A sheet is easily swiped away by accident. With `dismissible={false}` only its own buttons close it, so give it one that does.",
    },
    {
      id: "drawer",
      title: "Drawer or Bottom Sheet",
      text: 'A Drawer with `side="bottom"` does for a panel with one height that needs no handle. Take a Bottom Sheet for phones, for several heights, and for forms: its footer stands on the keyboard.',
    },
  ],
  props: [
    {
      component: "BottomSheet",
      rows: rootProps,
      inherits: {
        text: "For the other props of BottomSheet and its parts, see",
        label: "Base UI Drawer",
        href: baseUi("drawer"),
      },
    },
    {
      component: "BottomSheetContent",
      rows: contentProps,
      inherits: everyPropOf("drawer", "Base UI's Drawer.Popup"),
    },
    { component: "BottomSheetHandle", rows: handleProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      height: ["content", "one-point", "three-points"],
      modal: [true, false],
      width: ["md", "full"],
      handle: [true, false],
    },
    except: [
      {
        when: { height: ["one-point", "three-points"], handle: [false] },
        why: "Without the handle only a swipe would change the height.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, opens the sheet." },
    {
      keys: "Enter or Space",
      action: "On the handle, goes to the next height, or closes a sheet with one height.",
    },
    { keys: "Up, Down", action: "On the handle, go one height up or down." },
    { keys: "Tab", action: "Moves between controls. One below the edge brings the sheet up." },
    {
      keys: "Escape",
      action: "Closes the sheet. With modal={false}, only while the focus is inside.",
    },
  ],
  accessibility:
    "Read as a dialog named by BottomSheetTitle. The handle is a button that says how far open the sheet is, so everything a swipe does works without one. Focus goes back to the trigger on closing.",
  motion:
    "Follows the finger, and slides to its height over 250 ms. With reduced motion it goes there at once.",
  size: { limit: 4400, why: "The heights, the handle and the footer that stays in sight." },
  variables: [
    {
      name: "--glowyx-bottom-sheet-radius",
      type: "radius",
      default: "1.25rem",
      description: "The two corners at the top.",
      part: "bottom-sheet-content",
    },
    {
      name: "--glowyx-bottom-sheet-width",
      default: "40rem",
      description: "The most width of a sheet that isn't as wide as the window.",
      part: "bottom-sheet-content",
    },
  ],
} as const satisfies Item;
