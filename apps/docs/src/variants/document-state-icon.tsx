import { DocumentStateIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type documentStateIcon from "../content/items/document-state-icon.ts";

export default function DocumentStateIconVariant(props: CombinationOf<typeof documentStateIcon>) {
  return <DocumentStateIcon {...props} />;
}
