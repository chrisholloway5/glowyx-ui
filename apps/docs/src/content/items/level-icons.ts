import type {
  BatteryLevelIconOwnProps,
  SignalLevelIconOwnProps,
  WifiLevelIconOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs, PropRow } from "../types.ts";

const level: PropRow = {
  type: "number | null",
  description:
    "How much there is, from 0 to 1. Left out, null or not a number, nobody knows, and a question mark says so. A number outside is cut to 0 or 1.",
};

const batteryLevelIconProps: PropDocs<BatteryLevelIconOwnProps> = {
  level,
  charging: {
    type: "boolean",
    default: "false",
    description: "Puts a bolt at the end of the battery. It warns of nothing while it charges.",
  },
  low: {
    type: "number",
    default: "0.2",
    description:
      "At this level and below, the battery warns: in the colour of errors and with an exclamation mark. 0 never warns.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "vertical stands the battery upright, so it fills from its foot.",
  },
  ...stateIconRows,
};

const signalLevelIconProps: PropDocs<SignalLevelIconOwnProps> = {
  level,
  off: {
    type: "boolean",
    default: "false",
    description: "Strikes the icon through, whatever the level.",
  },
  searching: {
    type: "boolean",
    default: "false",
    description:
      "Lets the bars light up in turn, whatever the level. Pass false when the search ends, and the bars go over to the level without a jump.",
  },
  bars: {
    type: "3 | 4 | 5",
    default: "4",
    description: "How many bars there are.",
  },
  ...stateIconRows,
};

const wifiLevelIconProps: PropDocs<WifiLevelIconOwnProps> = {
  ...signalLevelIconProps,
  bars: {
    type: "2 | 3 | 4",
    default: "3",
    description: "How many arcs there are. The dot belongs to the first of them.",
  },
};

export default {
  kind: "icon",
  id: "level-icons",
  title: "Level Icons",
  description: "Battery, wireless and mobile signal that show how much there is.",
  category: "icons",
  keywords: ["battery", "charging", "wifi", "signal strength", "reception", "network", "device"],
  imports: ["BatteryLevelIcon"],
  usage:
    'export function Headphones({ battery }: { battery: number | null }) {\n  return (\n    <p className="flex items-center gap-2">\n      <BatteryLevelIcon level={battery} />\n      {battery === null ? "Unknown" : `${Math.round(battery * 100)}%`}\n    </p>\n  );\n}',
  examples: [
    "level-icons-basic",
    "level-icons-device-list",
    "level-icons-network",
    "level-icons-battery",
    "level-icons-sizes",
  ],
  notes: [
    {
      id: "unknown",
      title: "Unknown isn't empty",
      text: "Many devices don't say how full they are, or not yet. Pass `null` then, or leave `level` out: a question mark stands in the icon. Don't turn it into 0, which sends people to look for a charger.",
    },
    {
      id: "edges",
      title: "Almost empty and almost full",
      text: "Anything above 0 shows at least a sliver, and 99% leaves a gap that can be seen. The bars of a signal are fewer than its levels: a bar lights up as soon as the level reaches into it, so one of four stands for 1 to 25%.",
    },
    {
      id: "strength",
      title: "From dBm to a level",
      text: "Devices often tell the strength of a signal in dBm, where -50 is close to the best and -90 close to nothing. Turn it into a number from 0 to 1 first.",
      code: "const level = Math.min(1, Math.max(0, (dBm + 90) / 40));",
    },
  ],
  props: [
    { component: "BatteryLevelIcon", rows: batteryLevelIconProps, inherits: svgNote },
    { component: "WifiLevelIcon", rows: wifiLevelIconProps, inherits: svgNote },
    { component: "SignalLevelIcon", rows: signalLevelIconProps, inherits: svgNote },
  ],
  variants: {
    axes: {
      icon: ["battery", "wifi", "signal"],
      level: ["unknown", "empty", "low", "half", "full"],
      state: ["default", "charging", "searching", "off"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { icon: ["battery"], state: ["searching", "off"] },
        why: "Only a signal is searched for or switched off.",
      },
      {
        when: { icon: ["wifi", "signal"], state: ["charging"] },
        why: "Only a battery charges.",
      },
      {
        when: { state: ["searching", "off"], level: ["unknown", "empty", "low", "full"] },
        why: "The level doesn't count while the icon searches or is off.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers, so put the figure beside it: "72%". Where there is no room for it, say it in label: "Battery 72%, charging". A low battery has an exclamation mark besides its colour, and the bars that aren\'t lit stay in sight. In right-to-left text the battery fills from the right and the bars grow to the left; the marks aren\'t turned round.',
  motion:
    "The battery fills over 300 ms. Bars come on one after the other, 50 ms apart, and go out the other way round. While it searches, they light up in turn, once in 1.6 seconds, for as long as it takes. It is CSS alone, and nothing plays for a level the page opens with. With reduced motion a search shows still bars at half strength, and every change is instant.",
  size: {
    limit: 2_400,
    why: "Three icons share their marks, the room that is cut out for them and the way bars light up, so they are one file.",
  },
} as const satisfies Item;
