"use client";

import { Input, Label, Slider, Toggle, ToggleGroup } from "glowyx-ui";
import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { chipClass } from "../chosen";
import { CopyCommand } from "../command";
import { useListQuery } from "../list-query";
import { loadFace } from "./load-face";
import { missingSigns, readSigns } from "./signs";
import { LONGEST } from "./specimens";
import { weightName } from "./weights";

const NAMES = ["text"] as const;

/** What people call the axes. One that isn't here goes by its tag. */
const axisNames: Readonly<Record<string, string>> = {
  wdth: "Width",
  opsz: "Optical size",
  slnt: "Slant",
  SOFT: "Softness",
  WONK: "Wonkiness",
  ROND: "Roundness",
  CASL: "Casual",
  CRSV: "Cursive",
  MONO: "Monospace",
  BNCE: "Bounce",
  INFM: "Informality",
  SPAC: "Spacing",
};

export interface Axis {
  tag: string;
  min: number;
  max: number;
  default: number;
}

export interface FontTesterProps {
  id: string;
  title: string;
  /** The value for font-family. */
  stack: string;
  /** The family of the file with every axis. */
  axesFamily: string;
  /** What that file weighs. */
  axesKb?: number | undefined;
  /** The weights it has, for a font that isn't variable. */
  weights?: readonly number[] | undefined;
  weight?: Axis | undefined;
  /** The axes beside the weight. */
  axes: readonly Axis[];
  own: { text: string; lang?: string | undefined; rtl?: true | undefined };
  signs?: string | undefined;
  partial?: true | undefined;
}

const stepOf = ({ min, max }: Axis) => (max - min <= 1 ? 0.01 : max - min <= 40 ? 0.5 : 1);

function AxisSlider({
  name,
  tag,
  axis,
  value,
  onValueChange,
}: {
  name: string;
  tag: string;
  axis: Axis;
  value: number;
  onValueChange: (value: number) => void;
}) {
  return (
    <Slider
      value={value}
      onValueChange={onValueChange}
      min={axis.min}
      max={axis.max}
      step={tag === "WONK" ? 1 : stepOf(axis)}
      aria-label={name}
    >
      <span aria-hidden="true" className="font-medium text-sm">
        {name} <code className="font-mono font-normal text-muted-foreground text-xs">{tag}</code>
      </span>
      <span aria-hidden="true" className="text-muted-foreground text-sm tabular-nums">
        {value}
      </span>
    </Slider>
  );
}

/** A font at any size, weight and axis, in the visitor's words, with the CSS for what is set. */
export function FontTester({
  id,
  title,
  stack,
  axesFamily,
  axesKb,
  weights,
  weight,
  axes,
  own,
  signs,
  partial,
}: FontTesterProps) {
  const fieldId = useId();
  const [{ values }, change] = useListQuery(NAMES);
  const typed = (values.text ?? "").slice(0, LONGEST);
  const text = typed.trim() || own.text;

  const start = weight ? weight.default : (weights?.find((each) => each === 400) ?? weights?.[0]);
  const [bold, setBold] = useState(start ?? 400);
  const [size, setSize] = useState<number>();
  const [moved, setMoved] = useState<Readonly<Record<string, number>>>({});
  const [axesState, setAxesState] = useState<"none" | "loading" | "ready" | "failed">("none");

  // Another text may need files that aren't there yet.
  useEffect(() => {
    loadFace(id, text).catch(() => {});
  }, [id, text]);

  function move(tag: string, value: number) {
    setMoved((before) => ({ ...before, [tag]: value }));
    if (axesState === "loading" || axesState === "ready") return;
    setAxesState("loading");
    loadFace(`${id}/axes`).then(
      () => setAxesState("ready"),
      () => setAxesState("failed"),
    );
  }

  const stage = useRef<HTMLParagraphElement>(null);
  const [drawn, setDrawn] = useState(64);
  // biome-ignore lint/correctness/useExhaustiveDependencies: read again when one of these changes it
  useEffect(() => {
    if (!stage.current || size) return;
    const read = () => {
      if (stage.current)
        setDrawn(Math.round(Number.parseFloat(getComputedStyle(stage.current).fontSize)));
    };
    const observer = new ResizeObserver(read);
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [size, text]);

  const others = axes.filter(({ tag, default: usual }) => (moved[tag] ?? usual) !== usual);
  const settings = others
    .filter(({ tag }) => tag !== "wdth")
    .map(({ tag }) => `"${tag}" ${moved[tag]}`)
    .join(", ");
  const stretch = others.some(({ tag }) => tag === "wdth") ? `${moved.wdth}%` : undefined;
  const css = [
    ...(bold !== 400 ? [`font-weight: ${bold};`] : []),
    ...(stretch ? [`font-stretch: ${stretch};`] : []),
    ...(settings ? [`font-variation-settings: ${settings};`] : []),
  ].join(" ");

  const missing = typed && signs ? missingSigns(readSigns(signs), typed) : [];
  const style = {
    "--signs": Math.max([...text].length, 6),
    fontFamily: axesState === "ready" ? `"${axesFamily}", ${stack}` : stack,
    fontWeight: bold,
    ...(stretch && { fontStretch: stretch }),
    ...(settings && { fontVariationSettings: settings }),
    ...(size && { fontSize: `${size / 16}rem` }),
  } as CSSProperties;

  return (
    <div className="flex flex-col gap-4 [--primary:var(--foreground)]">
      <div data-needs-script="" className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex min-w-0 grow basis-64 flex-col gap-1.5">
          <Label htmlFor={fieldId}>Your words</Label>
          <Input
            id={fieldId}
            size="lg"
            value={typed}
            onValueChange={(next) => change({ values: { text: next } })}
            maxLength={LONGEST}
            placeholder={own.text}
            autoComplete="off"
            spellCheck={false}
            dir="auto"
            className="text-lg"
          />
        </div>
        <Slider
          value={size ?? Math.min(160, Math.max(12, drawn))}
          onValueChange={setSize}
          min={12}
          max={160}
          aria-label="Size, in pixels"
          className="mb-1 grow basis-32 sm:max-w-48"
        >
          <span aria-hidden="true" className="font-medium text-sm">
            Size
          </span>
          <span aria-hidden="true" className="text-muted-foreground text-sm tabular-nums">
            {size ?? drawn} px
          </span>
        </Slider>
        {weight ? (
          <Slider
            value={bold}
            onValueChange={setBold}
            min={weight.min}
            max={weight.max}
            step={10}
            aria-label="Weight"
            className="mb-1 grow basis-32 sm:max-w-48"
          >
            <span aria-hidden="true" className="font-medium text-sm">
              Weight
            </span>
            <span aria-hidden="true" className="text-muted-foreground text-sm tabular-nums">
              {bold}
            </span>
          </Slider>
        ) : null}
      </div>
      {weights && weights.length > 1 ? (
        <ToggleGroup
          aria-label="Weight"
          size="sm"
          variant="outline"
          value={[String(bold)]}
          onValueChange={([next]) => next && setBold(Number(next))}
          data-needs-script=""
        >
          {weights.map((each) => (
            <Toggle key={each} value={String(each)} className={chipClass}>
              {weightName(each)}
            </Toggle>
          ))}
        </ToggleGroup>
      ) : null}

      <div className="@container grid min-h-64 place-items-center overflow-hidden rounded-lg border border-border bg-background px-6 py-10 sm:min-h-80 sm:px-10">
        <p
          ref={stage}
          lang={typed ? undefined : own.lang}
          dir={typed ? "auto" : own.rtl ? "rtl" : undefined}
          style={style}
          className="wrap-anywhere w-full text-balance text-center text-[length:clamp(2.25rem,calc(170cqi/var(--signs)),7rem)] leading-[1.15]"
        >
          {text}
        </p>
      </div>

      {missing.length > 0 ? (
        <p className="text-sm">
          {partial
            ? `This site has only a part of ${title}, for the text on this page. The font itself has thousands of signs more.`
            : `${title} has no ${missing.slice(0, 12).join(" ")}. Another font stands in there.`}
        </p>
      ) : null}

      {axes.length > 0 ? (
        <fieldset data-needs-script="" className="flex min-w-0 flex-col gap-3">
          <legend className="sr-only">More axes</legend>
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {axes.map((axis) => (
              <AxisSlider
                key={axis.tag}
                name={axisNames[axis.tag] ?? axis.tag}
                tag={axis.tag}
                axis={axis}
                value={moved[axis.tag] ?? axis.default}
                onValueChange={(value) => move(axis.tag, value)}
              />
            ))}
          </div>
          <p role="status" className="text-muted-foreground text-sm">
            {axesState === "failed"
              ? "The file with these axes couldn't be loaded. Move one to try again."
              : axesState === "loading"
                ? `Loading the file with every axis, ${axesKb} kB…`
                : axesState === "none"
                  ? `These come in a larger file, ${axesKb} kB for Latin letters. It loads when you move one.`
                  : `Set in the file with every axis, ${axesKb} kB for Latin letters.`}
          </p>
        </fieldset>
      ) : null}

      {weight || axes.length > 0 ? (
        <div
          data-needs-script=""
          className="flex min-h-10 min-w-0 items-center gap-3 border-border border-t pt-3"
        >
          <code className="wrap-anywhere min-w-0 flex-1 font-mono text-code text-muted-foreground">
            {css || "font-weight: 400;"}
          </code>
          <CopyCommand command={css || "font-weight: 400;"} what="the CSS" />
        </div>
      ) : null}
    </div>
  );
}
