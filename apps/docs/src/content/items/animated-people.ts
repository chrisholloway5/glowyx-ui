import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-people",
  title: "Animated People",
  description: "People, faces, keys and shields for teams, profiles and safety.",
  category: "icons",
  keywords: ["user", "account", "invite", "wave", "passkey", "fingerprint", "security", "sign in"],
  imports: ["AnimatedUserPlusIcon", "Button"],
  usage:
    "export function InviteButton() {\n  return (\n    <Button>\n      <AnimatedUserPlusIcon />\n      Invite\n    </Button>\n  );\n}",
  examples: [
    "animated-people-basic",
    "animated-people-greeting",
    "animated-people-team",
    "animated-people-sign-in",
  ],
  exampleTitles: {
    "animated-people-greeting": "A greeting",
    "animated-people-sign-in": "While the device waits",
    "animated-people-team": "Who may join",
  },
  notes: [
    {
      id: "which",
      title: "The twelve icons",
      text: "`AnimatedUserIcon`, `AnimatedUserPlusIcon`, `AnimatedUserCheckIcon`, `AnimatedUserXIcon`, `AnimatedUsersIcon`, `AnimatedSmileIcon`, `AnimatedHandWaveIcon`, `AnimatedShieldCheckIcon`, `AnimatedShieldAlertIcon`, `AnimatedKeyIcon`, `AnimatedFingerprintIcon` and `AnimatedFaceScanIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "waiting",
      title: "For as long as something waits",
      text: 'With `trigger="view"` and `repeat="infinite"` an icon goes on from the moment it is on the screen until you take it away. A fingerprint or a face fits the seconds in which `usePasskey` waits for the person.',
      code: '{waiting && <AnimatedFingerprintIcon trigger="view" repeat="infinite" />}',
    },
    {
      id: "neighbours",
      title: "Icons that keep a state",
      text: "These play and end as they began. A lock that opens and stays open is `LockToggleIcon`, one of the Open Close Icons, and a face that goes from sad to happy is Mood Face Icon. A picture of one certain person belongs in Avatar.",
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "user",
        "user-plus",
        "user-check",
        "user-x",
        "users",
        "smile",
        "hand-wave",
        "shield-check",
        "shield-alert",
        "key",
        "fingerprint",
        "face-scan",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
    except: [
      {
        when: { icon: ["fingerprint", "face-scan"], look: ["duotone"] },
        why: "They are drawn with open lines and have no closed shape to tint.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers, so the button needs words of its own. What a device waits for, and what came of it, is said by a line with `role="status"`, not by the icon.',
  motion:
    "The head nods, the plus shrinks and comes back, the tick and the cross draw themselves, the hand waves twice, the key turns, a line runs down the face. It takes 0.35 to 0.7 seconds, by the browser's own animations, and ends at the drawing it began with. With reduced motion the icon stands still.",
  size: {
    limit: 1_700,
    why: "It holds twelve drawings and their movements. An app carries those of the icons it imports.",
  },
} as const satisfies Item;
