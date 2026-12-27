import { WaveText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type waveText from "../content/items/wave-text.ts";

export default function WaveTextVariant(props: CombinationOf<typeof waveText>) {
  return (
    <p className="text-2xl">
      <WaveText {...props}>Out on the water</WaveText>
    </p>
  );
}
