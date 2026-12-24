import type { LockToggleIconOwnProps, SheetToggleIconOwnProps, StateIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const plain = (shows: string): PropDocs<StateIconOwnProps> => ({
  on: onRow(shows),
  ...stateIconRows,
});

const lockRows: PropDocs<LockToggleIconOwnProps> = {
  keyhole: { type: "boolean", default: "false", description: "Draws a keyhole." },
  ...plain("The lock is open."),
};

const sheetRows = (shows: string): PropDocs<SheetToggleIconOwnProps> => ({
  filled: {
    type: "boolean",
    default: "false",
    description: "Shows a sheet of paper inside while it is open.",
  },
  ...plain(shows),
});

export default {
  kind: "icon",
  id: "open-close-icons",
  title: "Open Close Icons",
  description: "Lock, folder, letter, box, book, link, plug and phone in both states.",
  category: "icons",
  keywords: ["unlock", "folder", "mail", "parcel", "unlink", "connect", "call", "hang up"],
  imports: ["Collapsible", "CollapsibleContent", "CollapsibleTrigger", "FolderToggleIcon"],
  usage:
    'export function Folder() {\n  return (\n    <Collapsible>\n      <CollapsibleTrigger className="flex items-center gap-2">\n        <FolderToggleIcon />\n        Photographs\n      </CollapsibleTrigger>\n      <CollapsibleContent>12 pictures</CollapsibleContent>\n    </Collapsible>\n  );\n}',
  examples: [
    "open-close-icons-basic",
    "open-close-icons-tree",
    "open-close-icons-linked-values",
    "open-close-icons-call",
  ],
  notes: [
    {
      id: "on",
      title: "What on means",
      text: "`on` is open for the lock, the folder, the letter, the box and the book. For the link and the plug it is joined, and for the phone a call that is running.",
    },
    {
      id: "lock",
      title: "A lock on a button",
      text: 'The lock shows how things are, not what a press will do. On a toggle named "Lock the room", pressed means locked, so give the icon the opposite.',
      code: '<Toggle aria-label="Lock the room" pressed={locked} onPressedChange={setLocked}>\n  <LockToggleIcon on={!locked} />\n</Toggle>',
    },
    {
      id: "phone",
      title: "A button to call and to hang up",
      text: 'A receiver that lies down is the sign for hanging up. Set `on` yourself and change the button\'s name from "Call" to "End the call". A button that changes its name has no `aria-pressed`.',
    },
  ],
  props: [
    { component: "LockToggleIcon", rows: lockRows, inherits: svgNote },
    { component: "FolderToggleIcon", rows: sheetRows("The folder is open."), inherits: svgNote },
    { component: "MailToggleIcon", rows: sheetRows("The letter is open."), inherits: svgNote },
    { component: "BoxToggleIcon", rows: plain("The box is open."), inherits: svgNote },
    { component: "BookToggleIcon", rows: plain("The book is open."), inherits: svgNote },
    { component: "LinkToggleIcon", rows: plain("The two links are joined."), inherits: svgNote },
    {
      component: "PlugToggleIcon",
      rows: plain("The plug is in its socket."),
      inherits: svgNote,
    },
    {
      component: "PhoneToggleIcon",
      rows: plain("A call is running, so the receiver lies down."),
      inherits: svgNote,
    },
  ],
  variants: {
    axes: {
      icon: ["lock", "folder", "mail", "box", "book", "link", "plug", "phone"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
  },
  accessibility:
    "Hidden from screen readers: `aria-expanded` says it for a folder, `aria-pressed` for a lock or a link, and a word for a letter that has been read. The two states differ in shape, not in colour. The folder, the book and the plug turn round in right-to-left text.",
  motion:
    "Each part moves where it would on the real thing: the shackle turns round its foot, the flap at its fold, the cover at the spine. It takes a fifth to a quarter of a second, in CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
  size: {
    limit: 2_100,
    why: "It is eight icons, each with two drawings and the way between them.",
  },
} as const satisfies Item;
