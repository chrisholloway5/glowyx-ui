import { cn } from "cn";

/** The colour only repeats the word. */
const tones: Record<string, string> = {
  GET: "text-info",
  POST: "text-success",
  PUT: "text-warning",
  PATCH: "text-warning",
  DELETE: "text-destructive",
};

export function ApiMethodSign({ method, size = "md" }: { method: string; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "shrink-0 font-mono font-semibold",
        size === "sm"
          ? "text-[0.6875rem]/5"
          : "rounded-md bg-muted px-1.5 text-xs/6 forced-colors:border",
        tones[method],
      )}
    >
      {method}
    </span>
  );
}
