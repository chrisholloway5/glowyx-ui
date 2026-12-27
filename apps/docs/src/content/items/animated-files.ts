import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-files",
  title: "Animated Files",
  description: "Files, folders, archives, clipboards and attachments.",
  category: "icons",
  keywords: ["document", "page", "new folder", "paper clip", "attach", "print", "zip", "sheet"],
  imports: ["AnimatedFilePlusIcon", "Button"],
  usage:
    "export function NewFileButton() {\n  return (\n    <Button>\n      <AnimatedFilePlusIcon />\n      New file\n    </Button>\n  );\n}",
  examples: [
    "animated-files-basic",
    "animated-files-menu",
    "animated-files-attach",
    "animated-files-buttons",
  ],
  exampleTitles: {
    "animated-files-attach": "A file that was added",
    "animated-files-buttons": "On buttons",
    "animated-files-menu": "In a menu",
  },
  notes: [
    {
      id: "which",
      title: "The ten icons",
      text: "`AnimatedFileIcon`, `AnimatedFileTextIcon`, `AnimatedFilePlusIcon`, `AnimatedFileCheckIcon`, `AnimatedFolderIcon`, `AnimatedFolderPlusIcon`, `AnimatedArchiveIcon`, `AnimatedClipboardIcon`, `AnimatedAttachmentIcon` and `AnimatedPrinterIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "added",
      title: "In a new row",
      text: 'An icon with `trigger="view"` plays once as soon as it is on the screen. In a list that grows, the tick draws itself on each file that comes in, and those that were there stay still.',
      code: '<AnimatedFileCheckIcon trigger="view" />',
    },
    {
      id: "neighbours",
      title: "Icons that say something about a file",
      text: "These are for what people do with files. What kind of file it is says File Type Icon, how far a document is says Document State Icon, and a folder that opens and stays open is `FolderToggleIcon`, one of the Open Close Icons.",
    },
    {
      id: "right-to-left",
      title: "In right-to-left text",
      text: "The lines of `AnimatedFileTextIcon` begin at the right and write themselves from there. The sheets are not turned round: their folded corner stays where people know it.",
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "file",
        "file-text",
        "file-plus",
        "file-check",
        "folder",
        "folder-plus",
        "archive",
        "clipboard",
        "attachment",
        "printer",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
    except: [
      {
        when: { icon: ["attachment"], look: ["duotone"] },
        why: "It is one bent wire and has no closed shape to tint.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers, so the button or the menu item needs words of its own. That a file was added or sent to the printer is said by a line with `role="status"`, not by the icon.',
  motion:
    "The corner folds a little further, text writes itself, the front of the folder leans out and shuts, the lid lifts, a sheet comes out of the printer. It takes 0.35 to 0.6 seconds, by the browser's own animations, and ends at the drawing it began with. With reduced motion the icon stands still.",
  size: {
    limit: 1_700,
    why: "It holds ten drawings and their movements. An app carries those of the icons it imports.",
  },
} as const satisfies Item;
