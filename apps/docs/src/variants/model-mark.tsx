import { ModelMark } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type modelMark from "../content/items/model-mark.ts";

export default function ModelMarkVariant({ pattern, ...props }: CombinationOf<typeof modelMark>) {
  return <ModelMark name="Nova 3" pattern={pattern === "on"} {...props} />;
}
