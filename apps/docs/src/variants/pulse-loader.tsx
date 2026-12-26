import { PulseLoader } from "glowyx-ui";
import { BluetoothIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type pulseLoader from "../content/items/pulse-loader.ts";

export default function PulseLoaderVariant({
  content,
  ...props
}: CombinationOf<typeof pulseLoader>) {
  return (
    <PulseLoader decorative {...props}>
      {content === "child" && <BluetoothIcon />}
    </PulseLoader>
  );
}
