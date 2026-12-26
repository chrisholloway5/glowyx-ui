import { Masonry } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type masonry from "../content/items/masonry.ts";

const heights = ["h-10", "h-6", "h-14", "h-8", "h-12", "h-5", "h-9", "h-7"];

export default function MasonryVariant({ columns, order, animate }: CombinationOf<typeof masonry>) {
  return (
    <Masonry
      items={heights}
      columns={columns}
      order={order}
      animate={animate}
      gap={2}
      padding={2}
      width="13.5rem"
      className="rounded-lg border border-border border-dashed"
    >
      {(height, at) => (
        <div
          className={`flex items-center justify-center rounded-sm border border-primary/30 bg-primary/10 text-xs ${height}`}
        >
          {at + 1}
        </div>
      )}
    </Masonry>
  );
}
