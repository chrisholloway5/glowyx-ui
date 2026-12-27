import { EditNotice } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type editNotice from "../content/items/edit-notice.ts";

const people = [
  { id: "ana", name: "Ana Silva" },
  { id: "ben", name: "Ben Okoro" },
];

const nothing = () => {};

export default function EditNoticeVariant({
  status,
  variant,
  size,
}: CombinationOf<typeof editNotice>) {
  return (
    <div className="w-80 max-w-full">
      <EditNotice
        status={status}
        variant={variant}
        size={size}
        people={status === "viewing" ? people : people.slice(0, 1)}
        onRequest={nothing}
        onTakeOver={nothing}
        onReload={nothing}
        onKeep={nothing}
        onCopy={nothing}
      />
    </div>
  );
}
