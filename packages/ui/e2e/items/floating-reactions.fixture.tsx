import {
  FloatingReactions,
  type FloatingReactionsActions,
  type FloatingReactionsProps,
} from "glowyx-ui";
import { useRef, useState } from "react";

/** All different, since equal ones rise as one. */
const eight = ["❤️", "👏", "😂", "😮", "🎉", "👍", "🔥", "🙏"];

function Stage(props: FloatingReactionsProps) {
  const floating = useRef<FloatingReactionsActions>(null);
  const [pressed, setPressed] = useState(0);
  return (
    <main style={{ width: 300 }}>
      <div data-stage="" style={{ position: "relative", height: 400 }}>
        <button
          type="button"
          onClick={() => setPressed((times) => times + 1)}
          style={{ position: "absolute", inset: 0, width: "100%" }}
        >
          Below the layer
        </button>
        <FloatingReactions actionsRef={floating} {...props} />
      </div>
      <button
        type="button"
        onClick={() => {
          for (const one of eight)
            floating.current?.send(one, { id: one, name: "Wilhelmina Featherstone" });
        }}
      >
        Send eight
      </button>
      <button
        type="button"
        onClick={() => {
          for (const one of [...eight, ...eight, ...eight]) floating.current?.send(one);
        }}
      >
        Send three of each
      </button>
      <button
        type="button"
        onClick={({ currentTarget }) => floating.current?.send("👏", { from: currentTarget })}
      >
        Send from here
      </button>
      <output>{pressed}</output>
    </main>
  );
}

export const End = () => <Stage names duration={10} />;
export const Start = () => <Stage names from="start" size="lg" duration={10} />;
export const Same = () => <Stage duration={10} />;
export const Short = () => <Stage duration={0.5} />;
