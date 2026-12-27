import { JsonViewer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type jsonViewer from "../content/items/json-viewer.ts";

type Look = CombinationOf<typeof jsonViewer>;

const plan = {
  name: "Studio",
  seats: 12,
  trial: false,
  limits: { projects: 40, storage: null },
  regions: ["eu", "us"],
};
const broken = '{\n  "name": "Studio",\n  "seats": 12,\n  "trial": no\n}';

export default function JsonViewerVariant({ size, surface, toolbar, state }: Look) {
  return (
    <JsonViewer
      value={state === "invalid" ? broken : plan}
      label="Plan"
      size={size}
      surface={surface}
      toolbar={toolbar === "on"}
      defaultSearch={state === "searching" ? "st" : ""}
      className="w-72"
    />
  );
}
