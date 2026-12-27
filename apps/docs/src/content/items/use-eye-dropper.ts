import type { UseEyeDropperReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseEyeDropperReturn> = {
  supported: {
    type: "boolean",
    description:
      "Whether the browser has a dropper. `false` on a server and in the first render, so show the button only when it is `true`.",
  },
  picking: {
    type: "boolean",
    description: "Whether the dropper is open now.",
  },
  pick: {
    type: "() => Promise<string | null>",
    description:
      'Opens the dropper. Resolves with the colour, such as `"#1e90ff"`, or with `null` after Escape, after `cancel()` and where there is no dropper. A second call while it is open gets the same answer.',
  },
  cancel: {
    type: "() => void",
    description: "Ends the open one, and `pick()` resolves with `null`.",
  },
};

export default {
  kind: "hook",
  id: "use-eye-dropper",
  title: "useEyeDropper",
  description: "Picks a colour from anywhere on the screen with the browser's own dropper.",
  category: "hooks",
  keywords: [
    "colour picker",
    "eyedropper",
    "pipette",
    "EyeDropper API",
    "brand colour",
    "hex code",
  ],
  imports: ["Button", "useEyeDropper"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function BrandColour() {
  const [colour, setColour] = useState("#1e90ff");
  const { supported, picking, pick } = useEyeDropper();

  const choose = async () => {
    const picked = await pick();
    if (picked) setColour(picked);
  };

  return (
    <div style={{ borderColor: colour }}>
      <input
        aria-label="Colour of the brand"
        value={colour}
        onChange={(event) => setColour(event.target.value)}
      />
      {supported && (
        <Button disabled={picking} focusableWhenDisabled onClick={choose}>
          Pick
        </Button>
      )}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-eye-dropper-basic", "use-eye-dropper-contrast"],
  exampleTitles: {
    "use-eye-dropper-basic": "Beside a field",
    "use-eye-dropper-contrast": "Text and its ground",
  },
  notes: [
    {
      id: "browsers",
      title: "Browsers without a dropper",
      text: "Many browsers have none, and so far no phone has one. There `supported` stays `false` and `pick()` resolves with `null`. A field for the colour works everywhere, so keep one beside the button.",
    },
    {
      id: "a-press",
      title: "Call it in a press",
      text: "A page may open the dropper only while it handles a press or a key. Called from a timer, `pick()` rejects with the browser's `NotAllowedError`.",
    },
    {
      id: "end",
      title: "When it ends",
      text: "The dropper closes after one colour, after Escape and when the component goes. Nothing on the screen is read before somebody presses, and then only that one colour.",
    },
  ],
  signature: "useEyeDropper(): UseEyeDropperReturn",
  parameters: {},
  returns: {
    type: "UseEyeDropperReturn",
    description: "What the browser can do, and two functions that stay the same on every render.",
    rows,
  },
  accessibility:
    "The dropper needs a pointer and a steady hand, and says nothing to a screen reader. Always leave a field in which the colour can be typed, and don't tell a colour by its look alone: show its code too.",
} as const satisfies Item;
