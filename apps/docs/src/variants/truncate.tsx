import { Truncate } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type truncate from "../content/items/truncate.ts";

export default function TruncateVariant({ at, state }: CombinationOf<typeof truncate>) {
  return (
    <div className="w-44 text-sm">
      <Truncate at={at}>
        {state === "cut" ? "photos/2026/spring-holiday-by-the-sea-14.jpg" : "photos/sea-14.jpg"}
      </Truncate>
    </div>
  );
}
