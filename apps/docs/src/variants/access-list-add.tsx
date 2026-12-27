import { AccessListAdd } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/access-list-add.ts";

export default function AccessListAddVariant(props: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <AccessListAdd
        {...props}
        rights={[{ id: "view", label: "Can view" }]}
        picker={() => null}
        onAdd={() => {}}
      />
    </div>
  );
}
