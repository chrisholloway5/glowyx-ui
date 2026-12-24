import { Pager } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pager from "../content/items/pager.ts";

export default function PagerVariant({ variant, size, state }: CombinationOf<typeof pager>) {
  return (
    <div className={variant === "numbers" ? "w-[42rem] max-w-full" : "w-56"}>
      <Pager
        label={`${variant}, ${size}, ${state}`}
        total={236}
        defaultPage={4}
        variant={variant}
        size={size}
        loading={state === "loading"}
        disabled={state === "disabled"}
      />
    </div>
  );
}
