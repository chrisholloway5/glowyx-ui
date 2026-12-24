import type { LucideIcon } from "lucide-react";
import { CircleCheckIcon, CircleXIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";

/** The looks Alert, Toast and Badge share. `error` is drawn in `destructive`. */
export type Status = "default" | "info" | "success" | "warning" | "error";

/** The chip's shape: a 24px circle that holds a 14px icon. It prints: the icon is drawn for the fill. */
export const statusChip =
  "flex size-6 shrink-0 items-center justify-center rounded-full [print-color-adjust:exact] [&>svg]:size-3.5";

/** A filled chip: each status colour sits behind its own -foreground, never as text on a surface. */
export const statusClasses: Record<Status, string> = {
  default: "bg-muted text-foreground",
  info: "bg-info text-info-foreground",
  success: "bg-success text-success-foreground",
  warning: "bg-warning text-warning-foreground",
  error: "bg-destructive text-destructive-foreground",
};

export const statusIcons: Record<Exclude<Status, "default">, LucideIcon> = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  error: CircleXIcon,
};
