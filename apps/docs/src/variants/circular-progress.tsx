import { CircularProgress, CircularProgressValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/circular-progress.ts";

export default function CircularProgressVariant({ status, ...look }: CombinationOf<typeof item>) {
  const small = look.size === "xs" || look.size === "sm";
  return (
    <CircularProgress
      {...look}
      value={status === "indeterminate" ? null : 65}
      status={status === "indeterminate" ? "running" : status}
      locale="en-US"
      aria-label="Upload"
    >
      {!small && <CircularProgressValue />}
    </CircularProgress>
  );
}
