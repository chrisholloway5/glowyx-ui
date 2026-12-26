import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-transfers",
  title: "Animated Transfers",
  description: "Download, upload, send, share, refresh, undo and the like.",
  category: "icons",
  keywords: ["cloud", "paper plane", "reload", "synchronise", "import", "export", "redo", "arrow"],
  imports: ["AnimatedDownloadIcon", "Button"],
  usage:
    "export function DownloadButton() {\n  return (\n    <Button>\n      <AnimatedDownloadIcon />\n      Download\n    </Button>\n  );\n}",
  examples: [
    "animated-transfers-basic",
    "animated-transfers-files",
    "animated-transfers-refresh",
    "animated-transfers-send",
  ],
  exampleTitles: {
    "animated-transfers-files": "On buttons",
    "animated-transfers-refresh": "While data loads",
    "animated-transfers-send": "A message on its way",
  },
  notes: [
    {
      id: "which",
      title: "The twelve icons",
      text: "`AnimatedDownloadIcon`, `AnimatedUploadIcon`, `AnimatedCloudDownloadIcon`, `AnimatedCloudUploadIcon`, `AnimatedSendIcon`, `AnimatedShareIcon`, `AnimatedImportIcon`, `AnimatedExportIcon`, `AnimatedRefreshIcon`, `AnimatedSyncIcon`, `AnimatedUndoIcon` and `AnimatedRedoIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "loading",
      title: "One that turns while something runs",
      text: "Refresh and Sync end where they began, so with `rest={0}` they go on without a stop. Let the same value start them and set `repeat`: when it goes back to 1, the turn under way is finished, and nothing jumps. Say in words too that something is loading, since the icon stands still for people who asked for less motion.",
      code: '<AnimatedRefreshIcon\n  trigger="none"\n  playKey={loading}\n  repeat={loading ? "infinite" : 1}\n  rest={0}\n/>',
    },
    {
      id: "send",
      title: "The paper plane",
      text: "The plane flies out of the icon at one corner and in again at the other. The icon's own box cuts it off, so don't give the icon the class `overflow-visible`.",
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "download",
        "upload",
        "cloud-download",
        "cloud-upload",
        "send",
        "share",
        "import",
        "export",
        "refresh",
        "sync",
        "undo",
        "redo",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
    except: [
      {
        when: {
          icon: ["download", "upload", "import", "export", "refresh", "sync", "undo", "redo"],
          look: ["duotone"],
        },
        why: "They are made of open lines and have no closed shape to tint.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers, so the button needs a word or a name of its own. An icon that turns tells nobody that something is loading: say it in a line with `role="status"`. Send, Share, Import, Export, Undo and Redo turn round in right-to-left text.',
  motion:
    "Trays, frames and clouds hold still, and the arrow moves the way it points. It takes 0.55 to 0.9 seconds, by the browser's own animations. Refresh makes a full turn and Sync half of one, after which it looks the same. With reduced motion the icon stands still.",
  size: {
    limit: 1_900,
    why: "It is twelve drawings with their movements. An app carries only those it imports.",
  },
} as const satisfies Item;
