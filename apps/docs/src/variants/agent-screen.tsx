import { AgentScreen } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type agentScreen from "../content/items/agent-screen.ts";

const page = (paper: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800"><path fill="${paper}" d="M0 0h1280v800H0z"/><path fill="#31506e" d="M0 0h1280v110H0z"/><rect x="340" y="180" width="600" height="540" rx="24" fill="#fff"/><path fill="#d5dce5" d="M400 250h300v36H400zM400 350h480v70H400zM400 460h480v70H400z"/><rect x="400" y="590" width="480" height="76" rx="38" fill="#31506e"/></svg>`,
  )}`;

const actions = [{ id: "opened", label: "Opened the form", src: page("#e6dfd2") }];

export default function AgentScreenVariant({
  state,
  variant,
  size,
}: CombinationOf<typeof agentScreen>) {
  return (
    <div className="w-lg max-w-full p-2">
      <AgentScreen
        variant={variant}
        size={size}
        status={
          state === "connecting"
            ? "pending"
            : state === "ended"
              ? "done"
              : state === "waiting"
                ? "waiting"
                : "running"
        }
        control={state === "person" ? "person" : "agent"}
        value={state === "past" ? "opened" : null}
        src={state === "connecting" ? undefined : page("#e9eef4")}
        alt="A form with two fields"
        pointer={{ x: 640, y: 628, pressed: true }}
        address="example.com/form"
        actions={actions}
        onControlChange={() => {}}
        // Without onInput: a screen that takes the keys is left by a key of its own, and here are six.
        onStop={() => {}}
      />
    </div>
  );
}
