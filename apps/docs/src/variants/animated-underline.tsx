import { AnimatedUnderline } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedUnderline from "../content/items/animated-underline.ts";

export default function AnimatedUnderlineVariant({
  variant,
  thickness,
  active,
}: CombinationOf<typeof animatedUnderline>) {
  return (
    <a href="#hours" className="rounded-md px-2 py-1 text-lg">
      <AnimatedUnderline variant={variant} thickness={thickness} active={active}>
        Opening hours
      </AnimatedUnderline>
    </a>
  );
}
