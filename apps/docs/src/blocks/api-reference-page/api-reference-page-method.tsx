import { cn } from "cn";

/** The colour only repeats the word. */
const tones: Record<string, string> = {
  GET: "text-info",
  POST: "text-success",
  // Amber alone is too pale to read on white.
  PUT: "text-[color-mix(in_oklab,var(--warning)_calc(45%+var(--glow-dark,0)*55%),var(--foreground))]",
  PATCH:
    "text-[color-mix(in_oklab,var(--warning)_calc(45%+var(--glow-dark,0)*55%),var(--foreground))]",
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
