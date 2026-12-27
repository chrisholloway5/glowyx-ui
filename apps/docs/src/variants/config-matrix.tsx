import { ConfigMatrix } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/config-matrix.ts";

export default function ConfigMatrixVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <ConfigMatrix
      size={size}
      places={[
        { id: "test", label: "Test" },
        { id: "live", label: "Live" },
      ]}
      settings={[{ key: "TIMEOUT", values: { test: "30", live: "60" } }]}
    />
  );
}
