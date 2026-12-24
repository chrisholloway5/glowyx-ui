import { SendStopIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sendStopIcon from "../content/items/send-stop-icon.ts";

export default function SendStopIconVariant(props: CombinationOf<typeof sendStopIcon>) {
  return <SendStopIcon {...props} />;
}
