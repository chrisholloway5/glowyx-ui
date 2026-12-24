"use client";

import { cn } from "cn";
import { Slider, Toggle, ToggleGroup } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { chipClass } from "../chosen";
import { CopyCommand } from "../command";
import { lettersIn } from "./fit";
import { loadFace } from "./load-face";
import { missingSigns, readSigns } from "./signs";
import { weightName } from "./weights";
import { useTyped, WordsField } from "./words";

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
  /** What an app calls it: "--font-serif". */
  variable: string;
  /** What its italics weigh, for a font that has some. */
  italicKb?: number | undefined;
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
  /** What else one can do with the font, beside copying its CSS. */
  children?: ReactNode;
}

const stepOf = ({ min, max }: Axis) => (max - min <= 1 ? 0.01 : max - min <= 40 ? 0.5 : 1);

function AxisSlider({
  name,
  tag,
  axis,
  value,
  disabled,
  onValueChange,
}: {
  name: string;
  tag: string;
  axis: Axis;
  value: number;
  disabled: boolean;
  onValueChange: (value: number) => void;
}) {
  return (
    <Slider
      value={value}
      onValueChange={onValueChange}
      min={axis.min}
      max={axis.max}
      step={tag === "WONK" ? 1 : stepOf(axis)}
      disabled={disabled}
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

/** What the site's files with italics are without: they are for the Latin letters of Western Europe. */
const NOT_IN_ITALICS = /[^\0-\u00ff\u0131\u0152\u0153\u2000-\u206f\u20ac\u2122]/u;

type Loaded = "none" | "loading" | "ready" | "failed";

/** A file that is only fetched when somebody asks for what is in it. */
function useLater(sheet: string, text?: string): readonly [Loaded, () => void] {
  const [state, setState] = useState<Loaded>("none");
  function ask() {
    if (state === "loading" || state === "ready") return;
    setState("loading");
    loadFace(sheet, text).then(
      () => setState("ready"),
      () => setState("failed"),
    );
  }
  return [state, ask];
}

/** A font at any size, weight and axis, in the visitor's words, with the CSS for what is set. */
export function FontTester({
  id,
  title,
  stack,
  variable,
  italicKb,
  axesFamily,
  axesKb,
  weights,
  weight,
  axes,
  own,
  signs,
  partial,
  children,
}: FontTesterProps) {
  const [typed, type] = useTyped();
  const text = typed.trim() || own.text;

  const start = weight ? weight.default : (weights?.find((each) => each === 400) ?? weights?.[0]);
  const [bold, setBold] = useState(start ?? 400);
  const [size, setSize] = useState<number>();
  const [moved, setMoved] = useState<Readonly<Record<string, number>>>({});
  const [axesState, askForAxes] = useLater(`${id}/axes`);
  const [italic, setItalic] = useState(false);
  const [italicState, askForItalic] = useLater(`${id}/italic`);
  const slanted = italic && italicState === "ready";

  // Another text may need files that aren't there yet.
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    loadFace(id, text).then(
      () => current && setFailed(false),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [id, text]);

  function move(tag: string, value: number) {
    setMoved((before) => ({ ...before, [tag]: value }));
    askForAxes();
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

  // The site has its italics without these axes.
  const others = slanted
    ? []
    : axes.filter(({ tag, default: usual }) => (moved[tag] ?? usual) !== usual);
  const settings = others
    .filter(({ tag }) => tag !== "wdth")
    .map(({ tag }) => `"${tag}" ${moved[tag]}`)
    .join(", ");
  const stretch = others.some(({ tag }) => tag === "wdth") ? `${moved.wdth}%` : undefined;
  const css = [
    `font-family: var(${variable});`,
    ...(size ? [`font-size: ${size / 16}rem;`] : []),
    ...(bold !== 400 ? [`font-weight: ${bold};`] : []),
    ...(slanted ? ["font-style: italic;"] : []),
    ...(stretch ? [`font-stretch: ${stretch};`] : []),
    ...(settings ? [`font-variation-settings: ${settings};`] : []),
  ].join(" ");

  const missing = typed && signs ? missingSigns(readSigns(signs), typed) : [];
  const style = {
    "--letters": Math.max(lettersIn(text), 6),
    fontFamily: axesState === "ready" && !slanted ? `"${axesFamily}", ${stack}` : stack,
    fontWeight: bold,
    // What the font has no drawing for stays as it is, and isn't smeared or slanted by the browser.
    fontSynthesis: "none",
    ...(slanted && { fontStyle: "italic" }),
    ...(stretch && { fontStretch: stretch }),
    ...(settings && { fontVariationSettings: settings }),
    ...(size && { fontSize: `${size / 16}rem` }),
  } as CSSProperties;

  return (
    <div className="flex flex-col gap-4 [--primary:var(--foreground)]">
      <div data-needs-script="" className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex min-w-0 grow basis-64 flex-col gap-1.5">
          <WordsField typed={typed} onType={type} own={own.text} />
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
      {(weights && weights.length > 1) || italicKb ? (
        <div data-needs-script="" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {weights && weights.length > 1 ? (
            <ToggleGroup
              aria-label="Weight"
              size="sm"
              variant="outline"
              value={[String(bold)]}
              onValueChange={([next]) => next && setBold(Number(next))}
            >
              {weights.map((each) => (
                <Toggle key={each} value={String(each)} className={chipClass}>
                  {weightName(each)}
                </Toggle>
              ))}
            </ToggleGroup>
          ) : null}
          {italicKb ? (
            <>
              <Toggle
                size="sm"
                variant="outline"
                pressed={italic}
                onPressedChange={(on) => {
                  setItalic(on);
                  if (on) askForItalic();
                }}
                className={cn("italic", chipClass)}
              >
                Italic
              </Toggle>
              <p role="status" className="text-muted-foreground text-sm">
                {italic && italicState === "loading"
                  ? `Loading its italics, ${italicKb} kB…`
                  : italic && italicState === "failed"
                    ? "Its italics couldn't be loaded. Turn them off and on to try again."
                    : slanted && NOT_IN_ITALICS.test(text)
                      ? "This site has its italics for Western European letters. Another font stands in for the rest."
                      : null}
              </p>
            </>
          ) : null}
        </div>
      ) : null}

      {/* On a phone the font comes first, and what sets it below. */}
      <div className="@container grid min-h-64 max-sm:order-first place-items-center overflow-hidden rounded-lg border border-border bg-background px-6 py-10 sm:min-h-80 sm:px-10">
        <p
          ref={stage}
          lang={typed ? undefined : own.lang}
          dir={typed ? "auto" : own.rtl ? "rtl" : undefined}
          style={style}
          className="wrap-anywhere w-full text-balance text-center text-[length:clamp(2.25rem,calc(170cqi/var(--letters)),7rem)] leading-[1.15]"
        >
          {text}
        </p>
      </div>

      {failed ? (
        <p role="status" className="text-sm">
          {title} couldn&apos;t be loaded, so another font stands here. Type something to try again.
        </p>
      ) : missing.length > 0 ? (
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
                disabled={slanted}
                onValueChange={(value) => move(axis.tag, value)}
              />
            ))}
          </div>
          <p role="status" className="text-muted-foreground text-sm">
            {slanted
              ? "Its italics are shown without these axes."
              : axesState === "failed"
                ? "The file with these axes couldn't be loaded. Move one to try again."
                : axesState === "loading"
                  ? `Loading the file with every axis, ${axesKb} kB…`
                  : axesState === "none"
                    ? `These come in a larger file, ${axesKb} kB for Latin letters. It loads when you move one.`
                    : `Set in the file with every axis, ${axesKb} kB for Latin letters.`}
          </p>
        </fieldset>
      ) : null}

      <div
        data-needs-script=""
        className="flex min-h-10 min-w-0 flex-wrap items-center gap-3 border-border border-t pt-3"
      >
        <code className="wrap-anywhere min-w-0 grow basis-56 font-mono text-code text-muted-foreground">
          {css}
        </code>
        <CopyCommand command={css} what="the CSS" />
        {children}
      </div>
    </div>
  );
}
