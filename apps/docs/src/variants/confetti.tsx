import { Button, type ConfettiShape, fireConfetti } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type confetti from "../content/items/confetti.ts";

const names = { burst: "Burst", sides: "Sides", rain: "Rain", fireworks: "Fireworks" };
const all: ConfettiShape[] = ["paper", "dot", "streamer"];

/** The button that fires it: a whole table of showers can't be in the air at once. */
export default function ConfettiVariant({ preset, shapes }: CombinationOf<typeof confetti>) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={(event) => {
        const from = event.currentTarget;
        void fireConfetti({ preset, from, shapes: shapes === "mixed" ? all : [shapes] });
      }}
    >
      {names[preset]}, {shapes}
    </Button>
  );
}
