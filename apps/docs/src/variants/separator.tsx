import { Separator } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/separator.ts";

export default function SeparatorVariant({ orientation }: CombinationOf<typeof item>) {
  return (
    <div
      className={
        orientation === "vertical" ? "flex h-6 items-center gap-3 text-sm" : "w-40 text-sm"
      }
    >
      Drafts
      <Separator orientation={orientation} className="data-[orientation=horizontal]:my-2" />
      Sent
    </div>
  );
}
