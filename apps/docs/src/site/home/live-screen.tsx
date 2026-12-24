"use client";

import type { ComponentProps } from "react";
import { BlockThumbnail } from "../block-thumbnail";
import { useMotionPaused } from "../motion";

/** A template on one of the three screens. While motion is paused its picture stands still. */
export function LiveScreen(props: Omit<ComponentProps<typeof BlockThumbnail>, "still">) {
  return <BlockThumbnail {...props} still={useMotionPaused()} />;
}
