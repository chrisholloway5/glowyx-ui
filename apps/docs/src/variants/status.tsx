import { Status } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type status from "../content/items/status.ts";

const words = {
  default: "Paused",
  info: "Scheduled",
  success: "Online",
  warning: "Delayed",
  error: "Failed",
  progress: "Syncing",
};

export default function StatusVariant({
  tone,
  variant,
  size,
  pulse,
}: CombinationOf<typeof status>) {
  return (
    <Status tone={tone} variant={variant} size={size} pulse={pulse === "on"}>
      {words[tone]}
    </Status>
  );
}
