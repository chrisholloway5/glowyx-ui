"use client";

import { cn } from "cn";
import type { CSSProperties } from "react";
import { centredInside, longestText } from "../../lib/chart-axis-math.js";
import { round as short, tickTexts } from "../../lib/chart-utils.js";
import { fitNumbers, moveLabels } from "../../lib/linear-gauge-layout.js";

// The texts of a Linear Gauge: the marks and numbers of a scale, and the labels of its pointers.

// In rem: the shortest horizontal scale, which is that of a phone of 320px, and where wider ones begin to show more.
const EXTENTS = [16, 20, 32, 48];
const fromWidth = ["", "@max-xs:hidden", "@max-lg:hidden", "@max-3xl:hidden"];
/** The height of a line of text, with a little space. */
const LINE = 1.125;

const glide = "transition-all duration-300 motion-reduce:transition-none";

/** A place on the scale, which runs up or to the right on every page. */
export const scalePlace = (at: number, upright: boolean): CSSProperties =>
  upright ? { bottom: `${short(at * 100)}%` } : { left: `${short(at * 100)}%` };

/** What moves a text back by half of itself, and where it runs along the scale by what keeps it inside. */
const centred = (at: number, upright: boolean) =>
  upright ? "translateY(50%)" : `translateX(${centredInside(at * 100, "(100cqi - 0.5rem)")})`;

/**
 * As wide as the widest of the texts, for a column whose own texts are placed and so have no width for it. Labels are
 * bold in part and have gaps, so they ask for a little more.
 */
function Widest({
  slot,
  texts,
  labels = false,
}: {
  slot: string;
  texts: readonly string[];
  labels?: boolean | undefined;
}) {
  return [...new Set(texts)].map((text) => (
    <span
      key={text}
      data-slot={`${slot}-widest`}
      aria-hidden="true"
      className={cn(
        "invisible block h-0 overflow-hidden whitespace-nowrap",
        labels && "pe-2 font-semibold",
      )}
      suppressHydrationWarning
    >
      {text}
    </span>
  ));
}

/** The marks and the numbers of one scale. The second one stands on the other side. */
export function LinearGaugeScale({
  slot,
  name,
  marks,
  numbers,
  format,
  locale,
  upright,
  length,
  round,
  texts: shown,
}: {
  slot: string;
  name: "" | "second-";
  marks: readonly { value: number; at: number }[];
  numbers: Intl.NumberFormat;
  format: Intl.NumberFormatOptions | undefined;
  locale: Intl.LocalesArgument | undefined;
  upright: boolean;
  /** Of a vertical scale, in rem. */
  length: number;
  /** Whether the marks are round numbers, one step apart. */
  round: boolean;
  texts: "all" | "ends" | "none";
}) {
  if (marks.length === 0) return null;
  const texts =
    round && marks.length > 1
      ? tickTexts(
          marks.map((mark) => mark.value),
          locale,
          format,
        )
      : marks.map((mark) => numbers.format(mark.value));
  const levels = fitNumbers(
    marks.map(({ at }) => at),
    texts.map((text) => (upright ? 0.75 : longestText([text]) * 0.45)),
    upright ? [length] : EXTENTS,
  );
  const after = name === "";
  const strip = (
    <div
      data-slot={`${slot}-${name}ticks`}
      className={cn("relative shrink-0", upright ? "w-1.5" : "h-1.5")}
    >
      {marks.map(({ at }) => (
        <span
          key={at}
          data-slot={`${slot}-${name}tick`}
          className={cn(
            "absolute bg-muted-foreground/50 [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
            upright ? "inset-x-0 h-px translate-y-1/2" : "inset-y-0 w-px -translate-x-1/2",
          )}
          style={scalePlace(at, upright)}
        />
      ))}
    </div>
  );
  const written = marks.flatMap((mark, i) => {
    const level = levels[i] ?? null;
    const isEnd = i === 0 || i === marks.length - 1;
    return level === null || (shown === "ends" && !isEnd)
      ? []
      : [{ ...mark, level, text: texts[i] as string }];
  });
  const texted =
    shown === "none" ? null : (
      <div
        data-slot={`${slot}-${name}numbers`}
        className={cn("relative shrink-0 tabular-nums", !upright && "h-4")}
      >
        {upright ? <Widest slot={slot} texts={written.map(({ text }) => text)} /> : null}
        {written.map(({ at, text, level }) => (
          <bdi
            key={at}
            data-slot={`${slot}-${name}number`}
            className={cn("absolute whitespace-nowrap leading-4", fromWidth[level])}
            style={{
              ...scalePlace(at, upright),
              ...(upright ? { [after ? "right" : "left"]: 0 } : {}),
              transform: centred(at, upright),
            }}
            suppressHydrationWarning
          >
            {text}
          </bdi>
        ))}
      </div>
    );
  return (
    <>
      {after ? strip : texted}
      {after ? texted : strip}
    </>
  );
}

export interface LinearGaugeReading {
  id: string;
  label: string;
  at: number;
  text: string;
  secondText: string | undefined;
  band: { label: string } | null | undefined;
}

/** What the pointers say, each beside its own, with hairlines where there are several. */
export function LinearGaugeLabels({
  slot,
  readings,
  upright,
  named,
  length,
  empty,
}: {
  slot: string;
  readings: readonly LinearGaugeReading[];
  upright: boolean;
  /** Whether each reading has a name of its own, as several have. */
  named: boolean;
  /** Of a vertical scale, in rem. */
  length: number;
  /** Stands there without a reading. */
  empty: string | undefined;
}) {
  // Below each other a label is a line high. Beside each other all are as wide as the longest, and no wider than their part.
  const most = EXTENTS[0] as number;
  const share = most / Math.max(1, readings.length);
  const part = share - 0.25;
  const widest = Math.max(
    ...readings.flatMap(({ label, text }) => [
      longestText([label]) * 0.42,
      longestText([text]) * 0.48,
    ]),
  );
  const lineCount = upright && !named && readings[0]?.band ? 2 : 1;
  const moves = upright
    ? moveLabels(
        readings.map(({ at }) => at),
        LINE * lineCount,
        length,
      )
    : moveLabels(
        readings.map(({ at }) => at),
        Math.min(share, widest + 0.5),
        most,
      );

  const labels = readings.map(({ id, at, label, text, secondText, band }, i) => {
    const move = moves[i] as number;
    const style: CSSProperties =
      named || upright
        ? { [upright ? "bottom" : "left"]: `calc(${short(at * 100)}% + ${move}rem)` }
        : { ...scalePlace(at, upright), transform: centred(at, upright) };
    return (
      <div
        key={id}
        data-slot={`${slot}-label`}
        aria-hidden="true"
        className={cn(
          "absolute flex max-w-full gap-x-1.5 leading-[1.125rem]",
          glide,
          upright
            ? "translate-y-1/2 whitespace-nowrap"
            : named
              ? "bottom-0 w-max -translate-x-1/2 flex-col items-center text-center"
              : "bottom-0 items-baseline whitespace-nowrap",
          upright && !named && "flex-wrap",
        )}
        style={{ ...style, ...(named && !upright ? { maxWidth: `${short(part)}rem` } : {}) }}
      >
        {named ? (
          <span
            data-slot={`${slot}-name`}
            className={upright ? "min-w-0 truncate" : "wrap-anywhere line-clamp-2 leading-tight"}
          >
            {label}
          </span>
        ) : null}
        <bdi
          data-slot={`${slot}-value`}
          className={cn("font-semibold text-foreground tabular-nums", !named && "text-sm")}
          suppressHydrationWarning
        >
          {text}
        </bdi>
        {secondText ? (
          <bdi data-slot={`${slot}-second-value`} className="tabular-nums" suppressHydrationWarning>
            {secondText}
          </bdi>
        ) : null}
        {band && !named ? (
          <span
            data-slot={`${slot}-band-name`}
            className={cn("min-w-0 truncate", upright && "basis-full")}
          >
            {band.label}
          </span>
        ) : null}
      </div>
    );
  });

  /** Hairlines from the labels to their pointers. */
  const leaders = named ? (
    <div
      data-slot={`${slot}-leaders`}
      className={cn("relative shrink-0", upright ? "mx-1 w-3" : "my-0.5 h-2.5")}
    >
      {readings.map(({ id, at }, i) => {
        const move = moves[i] as number;
        const size = `${Math.abs(move)}rem`;
        return (
          <svg
            key={id}
            data-slot={`${slot}-leader`}
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute overflow-visible stroke-muted-foreground/60 forced-colors:stroke-[CanvasText]"
            style={
              upright
                ? {
                    bottom: `calc(${short(at * 100)}% + ${Math.min(0, move)}rem)`,
                    height: size,
                    minHeight: "0.0625rem",
                    left: 0,
                    width: "100%",
                  }
                : {
                    left: `calc(${short(at * 100)}% + ${Math.min(0, move)}rem)`,
                    width: size,
                    minWidth: "0.0625rem",
                    top: 0,
                    height: "100%",
                  }
            }
          >
            <path
              // From the label at the upper or the right end to its pointer.
              d={move > 0 ? "M100 0L0 100" : "M0 0L100 100"}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        );
      })}
    </div>
  ) : null;

  return (
    <>
      <div
        data-slot={`${slot}-labels`}
        className={cn(
          "relative",
          // Beside an upright scale a long name gives way, and not the page.
          upright ? "min-w-0" : "shrink-0",
          !upright && (named ? (widest > part ? "h-13" : "h-9") : "h-5"),
          upright && !named && "ms-1.5 text-sm",
        )}
      >
        {upright ? (
          <Widest
            slot={slot}
            labels
            texts={readings.flatMap(({ label, text, secondText = "", band }) => [
              `${label} ${text} ${secondText} `,
              named ? "" : (band?.label ?? ""),
            ])}
          />
        ) : null}
        {labels}
        {empty ? (
          <span
            data-slot={`${slot}-no-value`}
            className={cn("whitespace-nowrap", upright ? "block pt-0.5" : "absolute bottom-0")}
          >
            {empty}
          </span>
        ) : null}
      </div>
      {leaders}
    </>
  );
}
