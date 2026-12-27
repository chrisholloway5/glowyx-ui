import type { GamepadState, UseGamepadOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseGamepadOptions> = {
  deadZone: {
    type: "number",
    default: "0.15",
    description:
      "How far a stick may stand off its middle and still count as 0. No stick comes back to it exactly.",
    range: [0, 0.5, 0.01],
  },
  onPress: {
    type: "(button: number, pad: GamepadState) => void",
    description:
      "Called once for each button that goes down, not for one that is held since before the component came.",
  },
  onRelease: {
    type: "(button: number, pad: GamepadState) => void",
    description:
      "Called once for each button that comes up, also when its controller goes or the page is hidden.",
  },
};

const rows: PropDocs<GamepadState> = {
  index: {
    type: "number",
    description: "The browser's number for it. When it is unplugged, another one may get the same.",
  },
  id: { type: "string", description: "The browser's name for it." },
  buttons: { type: "readonly boolean[]", description: "Whether each button is down." },
  values: {
    type: "readonly number[]",
    description: "How far each button is pressed, from 0 to 1, for triggers.",
  },
  axes: {
    type: "readonly number[]",
    description:
      "Where the sticks are, from -1 to 1: across and down for each. It begins at 0 where the dead zone ends.",
  },
};

export default {
  kind: "hook",
  id: "use-gamepad",
  title: "useGamepad",
  description: "Reads game controllers: which are there, their buttons and their sticks.",
  category: "hooks",
  keywords: ["game controller", "joystick", "xbox", "playstation", "stick", "trigger", "games"],
  imports: ["useGamepad"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Jump() {
  const [jumps, setJumps] = useState(0);
  const { pads } = useGamepad({
    onPress: (button) => {
      if (button === 0) setJumps((count) => count + 1);
    },
  });

  return <p>{pads.length ? \`\${jumps} jumps\` : "Press a button on your controller"}</p>;
}`,
  clientUsage: true,
  examples: ["use-gamepad-basic", "use-gamepad-menu"],
  exampleTitles: {
    "use-gamepad-basic": "What a controller says",
    "use-gamepad-menu": "A menu for the sofa",
  },
  notes: [
    {
      id: "first-press",
      title: "The first press",
      text: "Browsers keep a controller to themselves until one of its buttons was pressed on the page. So ask for that press in words. `onPress` is called for it, too.",
    },
    {
      id: "held",
      title: "A button that opens something",
      text: "If a press opens a menu that uses the hook as well, the menu doesn't take the button that is still down for a press of its own. It counts there once it has been let go.",
    },
    {
      id: "frames",
      title: "Why it looks in each frame",
      text: "Browsers send an event when a controller comes or goes, but none for a button. The hook looks in each frame while a controller is there and the page is shown, and draws only when something has changed.",
    },
    {
      id: "buttons",
      title: "The numbers of the buttons",
      text: "On most controllers 0 is the lower button on the right (A or the cross), 1 the one to its right, 6 and 7 are the triggers, 9 is Start, and 12 to 15 are up, down, left and right. For a controller that the browser doesn't know the numbers are others, so let people choose their buttons in a game.",
    },
    {
      id: "allowed",
      title: "Where browsers keep quiet",
      text: 'Some browsers tell of controllers only on a page with HTTPS, and in an iframe only with `allow="gamepad"`. `pads` stays empty then.',
    },
    {
      id: "hidden",
      title: "While the page is hidden",
      text: "All buttons count as let go and all sticks as at rest, so that nothing drives on by itself.",
    },
  ],
  signature: "useGamepad(options?: UseGamepadOptions): UseGamepadReturn",
  parameters: {
    "options.deadZone": options.deadZone,
    "options.onPress": options.onPress,
    "options.onRelease": options.onRelease,
  },
  returns: {
    type: "{ pads: readonly GamepadState[] }",
    description: "The controllers that are there. Empty on a server.",
    rows,
  },
  accessibility:
    "A controller is one more way and never the only one: everything has to work with the keyboard, too. Move the real focus with it, as the menu does, so that screen readers go along.",
} as const satisfies Item;
