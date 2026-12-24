"use client";

import { cn } from "cn";
import { Button, buttonVariants, Input, Label, Toggle } from "glowyx-ui";
import { Palette, Shuffle } from "lucide-react";
import { type ReactNode, useDeferredValue, useId, useMemo, useState } from "react";
import { chipClass, swatchClass, swatchRingClass, swatchToggleClass } from "../chosen";
import { findPieces, type NameRow } from "../find-pieces";
import { focusFilter, type Press } from "../focus-on-navigate";
import { useListQuery } from "../list-query";
import { PartLink } from "../prose";
import { SiteLink } from "../site-link";
import { keptIn } from "../theme/apply";
import { type Corner, corners, type Hue, hues } from "./hues";
import { PresetScene } from "./preset-scene";
import { Swatch } from "./swatch";
import type { ClassCard, ThemeCards } from "./theme-list.ts";
import { cardLink, ThemePlate } from "./theme-plate";
import { wear } from "./use-theme";

const NAMES = ["hue", "corner", "contrast"];

/** With fewer pieces a filter is more in the way than it helps. */
const FILTER_FROM = 12;

const hrefOf = (id: string) => `/docs/themes/${id}/`;
const count = (number: number, one: string) => `${number} ${one}${number === 1 ? "" : "es"}`;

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

/** One corner of a box, as a filter shows it. */
const cornerDrawn: Record<Corner, string> = {
  square: "",
  soft: "rounded-ss-[4px]",
  round: "rounded-ss-full",
};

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
                  focused={preset.id === "preset-focus"}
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
  /** Without one, the title is for screen readers alone: the page has said it already. */
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-6", lead && "not-first:mt-6")}>
      <div className={lead ? "flex max-w-3xl flex-col gap-1" : "sr-only"}>
        <h2 id={id} className="font-bold font-stretch-expanded text-2xl tracking-tight">
          {title}
        </h2>
        {lead ? <p className="text-muted-foreground">{lead}</p> : null}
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
  /** Enough themes to choose from by colour, and to be surprised by. */
  const choice = themes.length > 2;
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
  const clear = (press: Press) => {
    change({ q: "", values: { hue: "", corner: "", contrast: "" } });
    focusFilter(press);
  };

  const isPart = parts.filter(([, , number]) => number > 0).length > 1;

  /** Another one than the site wears, from those on show if there are several. */
  function surprise() {
    const several = ofColour.length > 2 ? ofColour : themes;
    const now = keptIn("theme")?.id ?? "theme";
    const others = several.filter(({ id }) => id !== now);
    const theme = others[Math.floor(Math.random() * others.length)];
    if (theme) void wear(theme, setSaid);
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-8">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 print:hidden">
        {isPart ? (
          <nav aria-label="On this page">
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
        <div className="flex flex-wrap items-center gap-2">
          <SiteLink href="/theme/" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Palette aria-hidden="true" /> Make your own
          </SiteLink>
          {choice ? (
            <Button variant="ghost" size="sm" onClick={surprise} data-needs-script="">
              <Shuffle aria-hidden="true" /> Surprise me
            </Button>
          ) : null}
        </div>
      </div>
      {total >= FILTER_FROM ? (
        <search className="flex flex-col gap-2 border-border border-y py-3" data-needs-script="">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="min-w-0 grow basis-44">
              <Label htmlFor={inputId} className="sr-only">
                Find a theme or a style
              </Label>
              <Input
                id={inputId}
                type="search"
                autoComplete="off"
                placeholder={choice ? "Forest, print, shadow" : "Corners, dark, shadow"}
                value={q}
                onValueChange={(next) => change({ q: next })}
              />
            </div>
            {choice ? (
              <>
                <fieldset className="min-w-0">
                  <legend className="sr-only">Colour</legend>
                  <div className="-mx-1 flex min-h-10 flex-wrap items-center">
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
                          className={cn(swatchToggleClass, "max-sm:size-8")}
                        >
                          <span
                            className={cn("size-6 rounded-full", swatchClass, swatchRingClass)}
                            style={{ background: hues[id].colour }}
                          />
                        </Toggle>
                      ))}
                  </div>
                </fieldset>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 max-sm:gap-x-1">
                  <fieldset className="min-w-0">
                    <legend className="sr-only">Corners</legend>
                    <div className="flex flex-wrap items-center gap-1">
                      {(Object.keys(corners) as Corner[])
                        .filter((id) => there.corners.has(id))
                        .map((id) => (
                          <Toggle
                            key={id}
                            size="sm"
                            pressed={corner === id}
                            onPressedChange={(on) => change({ values: { corner: on ? id : "" } })}
                            className={cn(chipClass, "gap-2")}
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                "size-3 border-current border-s-2 border-t-2 max-sm:hidden",
                                cornerDrawn[id],
                              )}
                            />
                            {corners[id]}
                          </Toggle>
                        ))}
                    </div>
                  </fieldset>
                  <Toggle
                    size="sm"
                    pressed={strict}
                    onPressedChange={(on) => change({ values: { contrast: on ? "high" : "" } })}
                    className={chipClass}
                    title="Every word at 7:1 or more, by day and by night"
                  >
                    7:1 <span className="max-sm:sr-only">contrast</span>
                  </Toggle>
                </div>
              </>
            ) : null}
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

      {ofColour.length > 0 ? (
        <Part id="themes" title="Themes">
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
        <Part
          id="modes"
          title="Modes"
          lead="Changes that some people need, from a setting in your app or in their system."
        >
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
