import type { SkeletonProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const skeletonProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<SkeletonProps>>;

export default {
  kind: "component",
  id: "skeleton",
  title: "Skeleton",
  description: "A placeholder in the shape of content that is still loading.",
  category: "feedback",
  keywords: ["loading placeholder", "placeholder", "content loader", "shimmer"],
  imports: ["Skeleton"],
  usage: 'export function LoadingName() {\n  return <Skeleton className="h-4 w-32" />;\n}',
  examples: ["skeleton-basic"],
  props: [{ component: "Skeleton", rows: skeletonProps, inherits: renderNote("div") }],
  // Its size and shape come from classes.
  variants: null,
  accessibility:
    "Skeletons are hidden from screen readers. Mark the region that is loading with aria-busy, and say in text what is loading if it takes long.",
  motion: "It pulses; with reduced motion it holds still.",
} as const satisfies Item;
