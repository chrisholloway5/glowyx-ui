"use client";

import { cn } from "cn";
import { SiteLink } from "../site-link";
import type { ThemeCard } from "./theme-list.ts";
import { UseTheme } from "./use-theme";

export const cardLink =
  "rounded-sm font-extrabold font-stretch-expanded tracking-tight underline-offset-4 focus-visible:outline-hidden hover:underline focus-visible:ring-[3px] focus-visible:ring-ring";

/** The colours of a theme on what an app is made of, drawn once for each card, so without a component. */
function Scene() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-1 flex-col gap-2 rounded-lg border border-border bg-card p-3 text-card-foreground shadow-xs forced-color-adjust-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-lg tabular-nums leading-6">1,284</span>
        <span className="rounded-[calc(var(--radius)*4)] bg-accent px-2 py-0.5 font-medium text-accent-foreground text-xs">
          +12%
        </span>
      </div>
      <div className="flex h-12 items-end gap-1.5">
        {["h-1/2", "h-4/5", "h-3/5", "h-full", "h-2/3"].map((height, at) => (
          <span
            key={height}
            className={cn("flex-1 rounded-t-[calc(var(--radius)*0.3)]", height)}
            style={{ background: `var(--chart-${at + 1})` }}
          />
        ))}
      </div>
      <div className="mt-auto flex items-center gap-2">
        <span className="flex h-5 w-9 justify-end rounded-full bg-primary p-0.5">
          <span className="size-4 rounded-full bg-primary-foreground" />
        </span>
        <span className="h-5 flex-1 rounded-[calc(var(--radius)*0.5)] border border-input bg-background" />
        <span className="size-5 rounded-full bg-success" />
        <span className="size-5 rounded-full bg-warning" />
        <span className="size-5 rounded-full bg-destructive" />
      </div>
    </div>
  );
}

/** A theme that wears itself: its page, its words, and as its button the one that puts it on the site. */
export function ThemePlate({
  theme: { id, title, description },
  onSay,
}: {
  theme: Pick<ThemeCard, "id" | "title" | "description">;
  onSay?: (message: string) => void;
}) {
  return (
    <li
      data-wears={id}
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-background p-4 text-foreground only:col-span-full only:max-w-xl [.wireframe_&]:grayscale"
    >
      <div className="flex flex-col gap-0.5">
        <h3 className="text-xl leading-7">
          <SiteLink href={`/docs/themes/${id}/`} className={cardLink}>
            {title}
          </SiteLink>
        </h3>
        {/* Two lines for each, so that the scenes of a row stand level. All of it is on the theme's page. */}
        <p className="line-clamp-2 min-h-[2lh] text-muted-foreground text-sm">{description}</p>
      </div>
      <Scene />
      <UseTheme id={id} title={title} {...(onSay && { onSay })} />
    </li>
  );
}
