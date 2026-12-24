"use client";

import { cn } from "cn";
import { Input, Label, Toggle } from "glowyx-ui";
import { type ReactNode, useDeferredValue, useId, useMemo, useState } from "react";
import { chipClass, swatchClass, swatchRingClass, swatchToggleClass } from "../chosen";
import { findPieces, type NameRow } from "../find-pieces";
import { useListQuery } from "../list-query";
import { PartLink } from "../prose";
import { SiteLink } from "../site-link";
import { type Corner, corners, type Hue, hues } from "./hues";
import { PresetScene } from "./preset-scene";
import { Swatch } from "./swatch";
import type { ClassCard, ThemeCard, ThemeCards } from "./theme-list.ts";
import { UseTheme } from "./use-theme";

const NAMES = ["hue", "corner", "contrast"];

/** With fewer pieces a filter is more in the way than it helps. */
const FILTER_FROM = 12;

const hrefOf = (id: string) => `/docs/themes/${id}/`;
const count = (number: number, one: string) => `${number} ${one}${number === 1 ? "" : "es"}`;

const cardLink =
  "rounded-sm font-extrabold font-stretch-expanded tracking-tight underline-offset-4 focus-visible:outline-hidden hover:underline focus-visible:ring-[3px] focus-visible:ring-ring";

/** The colours of a theme on what an app is made of, drawn once for each card, so without a component. */
function Scene() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-1 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-xs"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-xl tabular-nums">1,284</span>
        <span className="rounded-[calc(var(--radius)*4)] bg-accent px-2 py-0.5 font-medium text-accent-foreground text-xs">
          +12%
        </span>
      </div>
      <div className="flex min-h-14 flex-1 items-end gap-1.5">
        {["h-1/2", "h-4/5", "h-3/5", "h-full", "h-2/3"].map((height, at) => (
          <span
            key={height}
            className={cn("flex-1 rounded-t-[calc(var(--radius)*0.3)]", height)}
            style={{ background: `var(--chart-${at + 1})` }}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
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
function ThemePlate({ theme, onSay }: { theme: ThemeCard; onSay: (message: string) => void }) {
  const { id, title, description } = theme;
  return (
    <li
      data-wears={id}
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-background p-5 text-foreground only:col-span-full only:max-w-xl [.wireframe_&]:grayscale"
    >
      <div className="flex min-h-20 flex-col gap-1">
        <h3 className="text-2xl leading-tight">
          <SiteLink href={hrefOf(id)} className={cardLink}>
            {title}
          </SiteLink>
        </h3>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <Scene />
      <UseTheme id={id} title={title} onSay={onSay} />
    </li>
  );
}

function CardWords({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-lg leading-snug">
        <SiteLink href={hrefOf(id)} className={cardLink}>
          {title}
        </SiteLink>
      </h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  );
}

/** As the label of a field beside it. */
const legend = "mb-2 font-medium text-sm leading-5";

const grid = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-5";

function Presets({ presets }: { presets: readonly ClassCard[] }) {
  return (
    <ul className={cn(grid, "gap-y-9 xl:grid-cols-3")}>
      {presets.map((preset) => {
        const [first] = preset.shown;
        return (
          <li key={preset.id} className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-1 items-center rounded-lg bg-muted p-4 [&>*]:w-full">
              {first ? (
                <PresetScene
                  still
                  name={first.name}
                  darkOnly={first.darkOnly}
                  className="bg-transparent"
                />
              ) : null}
            </div>
            <CardWords {...preset} />
            <p className="text-muted-foreground text-sm tabular-nums">
              {count(preset.count, "class")}
              {first ? (
                <>
                  , here <code className="font-mono text-code">{first.name}</code>
                </>
              ) : null}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Styles({ styles }: { styles: readonly ClassCard[] }) {
  return (
    <ul className={cn(grid, "gap-y-9 xl:grid-cols-3")}>
      {styles.map((style) => (
        <li key={style.id} className="flex min-w-0 flex-col gap-4">
          <div className="grid flex-1 grid-cols-3 content-center gap-4 overflow-hidden rounded-lg bg-muted p-5">
            {style.shown.map(({ name, sample }) => (
              <Swatch key={name} name={name} sample={sample} className="h-14 min-w-0" />
            ))}
          </div>
          <CardWords {...style} />
          <p className="text-muted-foreground text-sm tabular-nums">
            {count(style.count, "class")}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Part({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <div className="flex max-w-3xl flex-col gap-1">
        <h2 id={id} className="font-bold font-stretch-expanded text-2xl tracking-tight">
          {title}
        </h2>
        <p className="text-muted-foreground">{lead}</p>
      </div>
      {children}
    </section>
  );
}

const rowOf = ({ id, title, words }: { id: string; title: string; words: string }): NameRow => [
  id,
  title,
  words,
  "",
  "",
];

const isIn = <Key extends string>(list: Readonly<Record<Key, unknown>>, key: unknown): key is Key =>
  typeof key === "string" && Object.hasOwn(list, key);

/** All themes, presets, modes and styles, with what narrows them down. */
export function ThemeGallery({ themes, presets, modes, styles }: ThemeCards) {
  const inputId = useId();
  const [{ q, values }, change] = useListQuery(NAMES);
  const [said, setSaid] = useState("");
  const words = useDeferredValue(q);

  // The address may say anything: what isn't known counts for nothing.
  const { hue: wantedHue, corner: wantedCorner, contrast } = values;
  const hue = isIn(hues, wantedHue) ? wantedHue : undefined;
  const corner = isIn(corners, wantedCorner) ? wantedCorner : undefined;
  const strict = contrast === "high";
  const total = themes.length + presets.length + modes.length + styles.length;

  const found = useMemo(() => {
    const all = [...themes, ...presets, ...modes, ...styles].map(rowOf);
    return new Set(findPieces(all, words).map(([id]) => id));
  }, [themes, presets, modes, styles, words]);
  const fits = ({ id }: { id: string }) => found.has(id);
  const ofColour = themes.filter(
    (theme) =>
      fits(theme) &&
      (!hue || theme.hues.includes(hue)) &&
      (!corner || theme.corner === corner) &&
      (!strict || theme.strict),
  );
  // A colour, a corner and a contrast are a theme's. Nothing else has them.
  const narrowed = Boolean(hue || corner || strict);
  const others = narrowed ? [] : [presets, modes, styles].map((list) => list.filter(fits));
  const [shownPresets = [], shownModes = [], shownStyles = []] = others as [
    ClassCard[]?,
    ClassCard[]?,
    ClassCard[]?,
  ];
  const shown = ofColour.length + shownPresets.length + shownModes.length + shownStyles.length;
  const there = {
    hues: new Set(themes.flatMap((theme) => theme.hues)),
    corners: new Set(themes.map((theme) => theme.corner)),
  };
  const parts = [
    ["themes", "Themes", ofColour.length],
    ["presets", "Presets", shownPresets.length],
    ["modes", "Modes", shownModes.length],
    ["styles", "Styles", shownStyles.length],
  ] as const;
  const plates = (
    <ul className={cn(grid, "xl:grid-cols-3")}>
      {ofColour.map((theme) => (
        <ThemePlate key={theme.id} theme={theme} onSay={setSaid} />
      ))}
    </ul>
  );
  const clear = () => change({ q: "", values: { hue: "", corner: "", contrast: "" } });

  return (
    <div className="flex flex-col gap-12">
      {parts.filter(([, , number]) => number > 0).length > 1 ? (
        <nav aria-label="On this page" className="-mt-6 print:hidden">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {parts.map(([id, title, number]) =>
              number > 0 ? (
                <li key={id}>
                  <PartLink to={id}>{title}</PartLink>{" "}
                  <span className="text-muted-foreground tabular-nums">{number}</span>
                </li>
              ) : null,
            )}
          </ul>
        </nav>
      ) : null}
      {total >= FILTER_FROM ? (
        <search className="flex flex-col gap-4 rounded-xl border border-border p-4 sm:p-5">
          <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
            <div className="flex min-w-0 grow basis-56 flex-col gap-2">
              <Label htmlFor={inputId} className="leading-5">
                Find a theme or a style
              </Label>
              <Input
                id={inputId}
                type="search"
                autoComplete="off"
                placeholder="forest, print, shadow"
                value={q}
                onValueChange={(next) => change({ q: next })}
              />
            </div>
            <fieldset className="min-w-0">
              <legend className={legend}>Colour</legend>
              <div className="flex min-h-10 flex-wrap items-center sm:gap-1">
                {(Object.keys(hues) as Hue[])
                  .filter((id) => there.hues.has(id))
                  .map((id) => (
                    <Toggle
                      key={id}
                      size="icon-sm"
                      aria-label={hues[id].title}
                      title={hues[id].title}
                      pressed={hue === id}
                      onPressedChange={(on) => change({ values: { hue: on ? id : "" } })}
                      className={cn(swatchToggleClass, "max-sm:size-7")}
                    >
                      <span
                        className={cn("size-6 rounded-full", swatchClass, swatchRingClass)}
                        style={{ background: hues[id].colour }}
                      />
                    </Toggle>
                  ))}
              </div>
            </fieldset>
            <fieldset className="min-w-0">
              <legend className={legend}>Corners</legend>
              <div className="flex min-h-10 flex-wrap items-center gap-1">
                {(Object.keys(corners) as Corner[])
                  .filter((id) => there.corners.has(id))
                  .map((id) => (
                    <Toggle
                      key={id}
                      size="sm"
                      pressed={corner === id}
                      onPressedChange={(on) => change({ values: { corner: on ? id : "" } })}
                      className={chipClass}
                    >
                      {corners[id]}
                    </Toggle>
                  ))}
              </div>
            </fieldset>
            <fieldset className="min-w-0">
              <legend className={legend}>Contrast</legend>
              <div className="flex min-h-10 items-center">
                <Toggle
                  size="sm"
                  pressed={strict}
                  onPressedChange={(on) => change({ values: { contrast: on ? "high" : "" } })}
                  className={chipClass}
                >
                  7:1 or more
                </Toggle>
              </div>
            </fieldset>
          </div>
          <p role="status" className="text-muted-foreground text-sm empty:hidden">
            {words.trim() || narrowed ? `${shown} of ${total}` : ""}
          </p>
        </search>
      ) : null}
      <p role="status" className="sr-only">
        {said}
      </p>

      {shown === 0 ? (
        <p className="max-w-prose">
          Nothing here fits all of that.{" "}
          <button
            type="button"
            onClick={clear}
            className="cursor-pointer rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Show everything again
          </button>
        </p>
      ) : null}

      {/* Alone on the page they have its own heading. */}
      {total === themes.length ? plates : null}
      {ofColour.length > 0 && total > themes.length ? (
        <Part
          id="themes"
          title="Themes"
          lead="Each card wears its own theme, in the mode of this page. Its button puts the theme on the whole site."
        >
          {plates}
        </Part>
      ) : null}
      {shownPresets.length > 0 ? (
        <Part
          id="presets"
          title="Presets"
          lead="One trait at a time, as a class for a page or a part of it. They go over any theme."
        >
          <Presets presets={shownPresets} />
        </Part>
      ) : null}
      {shownModes.length > 0 ? (
        <Part id="modes" title="Modes" lead="What changes a whole page for a while.">
          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
            {shownModes.map((mode) => (
              <li key={mode.id} className="min-w-0 border-border border-t pt-4">
                <CardWords {...mode} />
              </li>
            ))}
          </ul>
        </Part>
      ) : null}
      {shownStyles.length > 0 ? (
        <Part
          id="styles"
          title="Styles"
          lead="Shadows, light, gradients and edges, each by the name of its class."
        >
          <Styles styles={shownStyles} />
        </Part>
      ) : null}
    </div>
  );
}
