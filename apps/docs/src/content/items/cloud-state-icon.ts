import type { CloudStateIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const cloudStateIconProps: PropDocs<CloudStateIconOwnProps> = {
  state: {
    type: '"saved" | "saving" | "offline" | "conflict" | "error"',
    default: '"saved"',
    description:
      "What became of the changes: saved, on their way, kept back without a connection, in conflict with another version, or not saved.",
  },
  quiet: {
    type: "boolean",
    default: "false",
    description:
      "Lets the icon fade 2 seconds after everything is saved. It keeps its room, and is back with the next state.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "cloud-state-icon",
  title: "Cloud State Icon",
  description: "A cloud that shows saved, saving, offline or a clash.",
  category: "icons",
  keywords: ["sync", "autosave", "save", "offline", "conflict", "backup", "upload"],
  imports: ["CloudStateIcon"],
  usage:
    'export function SaveState({ saving }: { saving: boolean }) {\n  return (\n    <p className="flex items-center gap-2">\n      <CloudStateIcon state={saving ? "saving" : "saved"} />\n      {saving ? "Saving" : "Saved"}\n    </p>\n  );\n}',
  examples: [
    "cloud-state-icon-basic",
    "cloud-state-icon-autosave",
    "cloud-state-icon-quiet",
    "cloud-state-icon-files",
  ],
  notes: [
    {
      id: "fast",
      title: "Saves that are fast",
      text: "Once the icon says that it saves, it does so for at least 600 ms before the tick comes, so a save of 80 ms doesn't flash by. No connection, a conflict and an error are shown at once.",
    },
    {
      id: "quiet",
      title: "Quiet when all is well",
      text: "With `quiet` the icon fades 2 seconds after the tick, and isn't there at all when the page opens with everything saved. Its room stays, so nothing beside it moves. Use it where the icon stands alone; a text beside it would stay behind.",
    },
    {
      id: "conflict",
      title: "Conflict or error",
      text: "`error` means that nothing was saved and trying again may help. `conflict` means that two people, or two devices, changed the same thing, and somebody has to choose. Give both a button that leads on.",
    },
    {
      id: "aloud",
      title: "Saying it aloud",
      text: 'The icon announces nothing. Tell people what they have to know, such as a lost connection, in an element with role="status". A sentence for each autosave would interrupt them all the time.',
    },
  ],
  props: [{ component: "CloudStateIcon", rows: cloudStateIconProps, inherits: svgNote }],
  variants: {
    axes: {
      state: ["saved", "saving", "offline", "conflict", "error"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [],
  },
  accessibility:
    "Hidden from screen readers, so put the state in words beside it. Where it stands alone, say it in label, which stays when a quiet icon has faded. Each state has a shape of its own and needs no colour.",
  motion:
    "While it saves, an arc goes round once a second. The tick, the cross and the slash draw themselves, and in a conflict the outline opens for an exclamation mark, all within half a second. Nothing plays for a state the page opens with, but for the arc. With reduced motion the arc stands still and changes are instant; a quiet icon still fades.",
} as const satisfies Item;
