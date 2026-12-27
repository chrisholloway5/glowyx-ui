import type { UseDeviceTiltOptions, UseDeviceTiltReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDeviceTiltOptions> = {
  onTilt: {
    type: "(tilt: DeviceTilt) => void",
    description:
      "Called at each word of the sensor, about 60 times a second, for what is moved by hand. The component is drawn for it only if it reads `tilt` as well.",
  },
  onShake: {
    type: "() => void",
    description:
      "Called when the device is shaken there, back and there again, once a second at most. One knock, such as on a table, is no shake. The browser is only asked for shakes while you give it.",
  },
  shakeAt: {
    type: "number",
    default: "15",
    description: "How hard a shake is, in metres per second squared.",
    range: [5, 40, 1],
  },
};

const rows: PropDocs<UseDeviceTiltReturn> = {
  status: {
    type: '"idle" | "asking" | "on" | "refused" | "unavailable"',
    description:
      '`"asking"` while somebody is being asked, or until the first word of the sensor. `"unavailable"` without a sensor or without HTTPS.',
  },
  tilt: {
    type: "DeviceTilt | null",
    description:
      "`front`: 0 when it lies flat, 90 when it stands upright. `side`: over 0 when its right side is lower. `turn`: which way it is turned, from 0 to 360, more when it is turned to the left, or `null`. All in degrees. It stays after `stop()`. A component that doesn't read it isn't drawn for it.",
  },
  start: {
    type: "() => Promise<boolean>",
    description:
      "Begins to listen. Call it in a press. Resolves with whether the device says anything.",
  },
  stop: { type: "() => void", description: "Listens no more." },
};

export default {
  kind: "hook",
  id: "use-device-tilt",
  title: "useDeviceTilt",
  description: "Tells how a phone is held and when it is shaken, once people have allowed it.",
  category: "hooks",
  keywords: [
    "device orientation",
    "accelerometer",
    "gyroscope",
    "shake",
    "spirit level",
    "parallax",
    "motion sensor",
  ],
  imports: ["Button", "useDeviceTilt"],
  usage: `export function Level() {
  const { status, tilt, start, stop } = useDeviceTilt();
  const isOn = status === "on";

  return (
    <div>
      <p>{isOn ? \`\${tilt?.side}° to the side\` : "Lay your phone on the table."}</p>
      <Button onClick={isOn ? stop : start}>{isOn ? "Stop" : "Measure"}</Button>
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-device-tilt-basic", "use-device-tilt-shake"],
  exampleTitles: {
    "use-device-tilt-basic": "A spirit level",
    "use-device-tilt-shake": "Shake to undo",
  },
  notes: [
    {
      id: "press",
      title: "Begin in a press",
      text: "An iPhone asks people whether the page may use its sensors, and only in a press. Chrome may ask too, from version 152 on. Say before what you need them for: after a no an iPhone doesn't ask again until the page is loaded anew.",
    },
    {
      id: "page",
      title: "As people see the page",
      text: "The browser's own angles, `beta` and `gamma`, belong to the device and change places when a phone is turned on its side. `front` and `side` go with the page and stay right.",
    },
    {
      id: "upright",
      title: "Best held like a book",
      text: "The browser's angles jump when a phone passes the point where it stands upright. Take changes near where people hold it, and bound them.",
    },
    {
      id: "frame",
      title: "In an iframe",
      text: 'The page around it has to allow it, with `allow="accelerometer; gyroscope"` on the iframe. Otherwise nothing is heard, and the status is `"refused"` or `"unavailable"`.',
    },
    {
      id: "motion",
      title: "Less motion",
      text: "A picture that moves with the phone makes some people sick. Leave it out while `useReducedMotion()` is true.",
    },
  ],
  signature: "useDeviceTilt(options?: UseDeviceTiltOptions): UseDeviceTiltReturn",
  parameters: {
    "options.onTilt": options.onTilt,
    "options.onShake": options.onShake,
    "options.shakeAt": options.shakeAt,
  },
  returns: {
    type: "UseDeviceTiltReturn",
    description:
      'Whether it listens, how the device is held, and two functions that stay the same. `"idle"` on a server.',
    rows,
  },
  accessibility:
    "Never the only way: some people have their phone fixed to a wheelchair, and a computer has no sensor. Offer a button for what a tilt or a shake does.",
} as const satisfies Item;
