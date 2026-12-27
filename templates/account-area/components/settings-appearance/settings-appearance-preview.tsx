"use client";

import { cn } from "cn";
import { Badge, buttonVariants, ThemeScope, type ThemeSettings, useMediaQuery } from "glowyx-ui";
import type { Look, preview as ourPreview } from "./settings-appearance-data";

/** What a look is for `useTheme` and for a ThemeScope. What stays as in your theme is left out. */
export const settingsOf = ({ brand, text, density, hasMoreContrast, hasLessMotion }: Look) => ({
  brand: brand ?? undefined,
  text,
  density,
  contrast: hasMoreContrast ? ("more" as const) : ("system" as const),
  // Never more than the device allows: this only takes away.
  motion: hasLessMotion ? ("none" as const) : ("normal" as const),
});

/** The other way round: the choices that the settings of `useTheme` stand for now. */
export const lookOf = ({ brand, text, density, contrast, motion }: ThemeSettings) =>
  ({
    brand: brand ?? null,
    text: text ?? "normal",
    density: density === "compact" || density === "touch" ? density : "normal",
    hasMoreContrast: contrast === "more",
    hasLessMotion: motion === "none",
  }) satisfies Omit<Look, "mode">;

/** A picture of the app that follows each choice, also where the page itself doesn't. */
export function LookPreview({
  look,
  preview,
  label,
}: {
  look: Look;
  preview: typeof ourPreview;
  label: string;
}) {
  const isDark = useMediaQuery("(prefers-color-scheme: dark)");
  const byDevice = isDark ? "dark" : "light";
  return (
    <ThemeScope
      role="img"
      aria-label={label}
      mode={look.mode === "system" ? byDevice : look.mode}
      {...settingsOf(look)}
      className="flex w-full min-w-0 flex-col gap-3 overflow-hidden rounded-lg border border-border bg-background p-4 text-foreground"
    >
      <span className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <span className="wrap-anywhere min-w-0 font-semibold text-sm">{preview.title}</span>
        <span
          className={cn(
            buttonVariants({ size: "sm" }),
            "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal",
          )}
        >
          {preview.action}
        </span>
      </span>
      <span className="flex min-w-0 flex-col divide-y divide-border rounded-md border border-border bg-card px-3 text-card-foreground">
        {preview.rows.map(({ name, state, share }, i) => (
          <span key={name} className="flex min-w-0 flex-col gap-2 py-2.5">
            <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 text-sm">{name}</span>
              <Badge
                variant={i === 0 ? "default" : "secondary"}
                className="wrap-anywhere h-auto max-w-full whitespace-normal"
              >
                {state}
              </Badge>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted forced-colors:border">
              <span
                className="block h-full rounded-full bg-primary forced-colors:bg-[Highlight]"
                style={{ inlineSize: `${share}%` }}
              />
            </span>
          </span>
        ))}
      </span>
    </ThemeScope>
  );
}

const lines = [
  { id: "title", className: "h-1.5 w-2/5 bg-foreground forced-colors:bg-[CanvasText]" },
  { id: "one", className: "h-1 w-full bg-muted-foreground/60 forced-colors:bg-[CanvasText]" },
  { id: "two", className: "h-1 w-4/5 bg-muted-foreground/60 forced-colors:bg-[CanvasText]" },
  { id: "button", className: "mt-1 h-2.5 w-1/3 bg-primary forced-colors:bg-[Highlight]" },
];

const Page = ({ mode }: { mode: "light" | "dark" }) => (
  <ThemeScope
    mode={mode}
    className={`flex min-w-0 flex-1 flex-col justify-center gap-1.5 bg-background p-[10%]`}
  >
    {lines.map((line) => (
      <span key={line.id} className={`rounded-full ${line.className}`} />
    ))}
  </ThemeScope>
);

/** A drawn window for one of the three choices. The device's own shows both. */
export function ModePicture({ mode }: { mode: Look["mode"] }) {
  return (
    // The card's picture makes a block of what is right in it.
    <span aria-hidden="true">
      <span className="flex size-full">
        {mode !== "dark" && <Page mode="light" />}
        {mode !== "light" && <Page mode="dark" />}
      </span>
    </span>
  );
}
