import { AccessList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/access-list.ts";

export default function AccessListVariant(props: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <AccessList
        {...props}
        onRightChange={() => {}}
        entries={[{ id: "ana", kind: "person", name: "Ana Silva", right: "view" }]}
        rights={[{ id: "view", label: "Can view" }]}
      />
    </div>
  );
}
