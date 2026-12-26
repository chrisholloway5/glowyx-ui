import { cn } from "cn";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type BarcodeFormat,
  type EncodedBarcode,
  encodeBarcode,
} from "../../lib/barcode-encode.js";
import { BarcodeCheck } from "./barcode-check.js";
import { InlineMessage } from "./inline-message.js";

export interface BarcodeOwnProps {
  /** The number or the text. A product's number gets its check digit when it has none. */
  value: string;
  /** What it is, for people who can't see it, such as "Parcel number". The value is read after it. */
  label: string;
  /** Default `"code-128"`, which takes any text without accents. */
  format?: BarcodeFormat | undefined;
  /** How high the bars are, in px. Default `64`. */
  height?: number | undefined;
  /**
   * How wide the thinnest bar is, in whole px: a scanner fails on blurred bars. All else follows from it,
   * and the code never shrinks. Default `2`.
   */
  moduleWidth?: number | undefined;
  /** Whether the value stands beside the bars, to be read and typed. Default `true`. */
  showValue?: boolean | undefined;
  /** Default `"below"`. */
  valuePosition?: "below" | "above" | undefined;
  /**
   * The empty edge at both ends, without which a scanner doesn't find the code. Turn it off only where
   * as much room is free around it. Default `true`.
   */
  quietZone?: boolean | undefined;
  /** `primary` is the theme's colour, as dark as a scanner needs it. Default `"ink"`, which is black. */
  tone?: "ink" | "primary" | undefined;
  /** The plate, white in dark mode too. `none` is for a label that is white already. Default `"white"`. */
  surface?: "white" | "none" | undefined;
  /** `90` turns it to the right, so that it is read from top to bottom. Default `0`. */
  rotate?: 0 | 90 | undefined;
  /** What stands there when the value can't be a barcode. Default: a sentence that says what is wrong. */
  errorLabel?: string | undefined;
}

export type BarcodeProps = BarcodeOwnProps & Omit<PartProps<"div">, "children">;

/** A digit of an EAN or UPC is as wide as seven of the thinnest bars. */
const DIGIT = 7;
/** Where such digits stand: how many together, and at which bar the first of them starts. */
const places: Partial<Record<BarcodeFormat, readonly (readonly [count: number, from: number])[]>> =
  {
    "ean-13": [
      [1, -10],
      [6, 3],
      [6, 50],
    ],
    "ean-8": [
      [4, 3],
      [4, 36],
    ],
    "upc-a": [
      [1, -9],
      [5, 10],
      [5, 50],
      [1, 97],
    ],
  };

interface BarsProps {
  code: EncodedBarcode;
  format: BarcodeFormat;
  height: number;
  /** The width of the thinnest bar, in whole px. */
  unit: number;
  showValue: boolean;
  above: boolean;
  quietZone: boolean;
  /** Whether there is a plate, which is seen on all sides. */
  padded: boolean;
  turned: boolean;
}

/** The bars with their value. */
function Bars({
  code: { bars, text, quiet },
  format,
  height,
  unit,
  showValue,
  above,
  quietZone,
  padded,
  turned,
}: BarsProps) {
  const digits = showValue ? places[format] : undefined;
  const [count = 0, from = 0] = digits?.at(-1) ?? [];
  // A digit that stands beside the bars has its room without a quiet zone too.
  const left = quietZone ? quiet[0] : Math.max(0, -(digits?.[0]?.[1] ?? 0));
  const right = quietZone ? quiet[1] : Math.max(0, from + count * DIGIT - bars.length);
  const units = left + bars.length + right;
  const width = units * unit;

  // The bars that have no digits under them are longer, as people know it from products.
  const more = digits ? 5 * unit : 0;
  const high = height + more;
  let path = "";
  for (const { 0: bar, index = 0 } of bars.matchAll(/1+/g)) {
    const short = digits?.some(([count, from]) => index >= from && index < from + count * DIGIT);
    path += `M${index} ${short && above ? more : 0}h${bar.length}v${short ? height : high}h-${bar.length}z`;
  }
  if (format === "itf-14") {
    // Along both ends of the bars: a scan at a slant could else read a part of the code as a whole one.
    for (const top of [0, height - 2 * unit]) {
      path += `M0 ${top}h${bars.length}v${2 * unit}h-${bars.length}z`;
    }
  }

  /** The value in groups, each with the room before it. */
  const groups: { room: number | string; signs: string }[] = [];
  if (digits) {
    let [end, done] = [-left, 0];
    for (const [count, from] of digits) {
      groups.push({ room: (from - end) * unit, signs: text.slice(done, done + count) });
      end = from + count * DIGIT;
      done += count;
    }
  } else if (format === "itf-14") {
    // The kind of carton, the country, the maker, the product and the check digit.
    const ends = [1, 3, 8, 13, 14];
    for (const [at, end] of ends.entries()) {
      groups.push({ room: at > 0 ? "1ch" : 0, signs: text.slice(ends[at - 1] ?? 0, end) });
    }
  }

  const value = showValue && (
    <span
      data-slot="barcode-value"
      translate="no"
      className={cn(
        "select-all font-mono",
        digits
          ? // Behind the last digit is only its letter spacing, which would let the plate scroll.
            "overflow-clip whitespace-nowrap leading-none [max-inline-size:100%]"
          : "self-center whitespace-pre-wrap wrap-anywhere text-center text-sm",
      )}
      style={
        digits && {
          fontSize: 8 * unit,
          // In between the longer bars.
          marginBlock: above ? `0 ${-more}px` : `${-more}px 0`,
          // Whatever the font, each digit stands in the middle of its own bars.
          letterSpacing: `calc(${DIGIT * unit}px - 1ch)`,
          paddingInlineStart: `calc((${DIGIT * unit}px - 1ch) / 2)`,
        }
      }
    >
      {groups.length > 0
        ? groups.map(({ room, signs }, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a group has its place, and two can be alike.
            <span key={at} style={{ marginInlineStart: room }}>
              {signs}
            </span>
          ))
        : text}
    </span>
  );

  return (
    <span
      data-slot="barcode-code"
      dir="ltr"
      className={cn(
        "box-content flex flex-col items-start",
        !digits && "gap-1",
        // The digit beside an EAN would else stand at the very edge of the plate.
        padded && ["[padding-block:--spacing(2)]", quietZone && "[padding-inline:--spacing(1)]"],
        turned && "[writing-mode:vertical-rl]",
      )}
      style={{ inlineSize: width }}
    >
      {above && value}
      <svg
        data-slot="barcode-bars"
        aria-hidden="true"
        viewBox={turned ? `${-high} ${-left} ${high} ${units}` : `${-left} 0 ${units} ${high}`}
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="block shrink-0"
        // Not in classes: a page's own rule for pictures would else shrink it.
        style={{
          width: turned ? high : width,
          height: turned ? width : high,
          maxWidth: "none",
        }}
      >
        <path fill="currentColor" transform={turned ? "rotate(90)" : undefined} d={path} />
      </svg>
      {!above && value}
    </span>
  );
}

const tones = {
  ink: "",
  // At this lightness every hue has 7:1 on white. A browser that can't work it out stays with black.
  primary:
    "supports-[color:oklch(from_red_l_c_h)]:text-[oklch(from_var(--primary)_min(l,0.4)_c_h)]",
};

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // No bundler, so no process: nobody is developing here.
    return false;
  }
}

/** The code, or why there is none. */
function encode(value: string, format: BarcodeFormat): EncodedBarcode | string {
  try {
    return encodeBarcode(value, format);
  } catch (error) {
    if (error instanceof RangeError) return error.message;
    throw error;
  }
}

/**
 * A barcode for a product, a parcel or a ticket. It is always dark on a white plate, also in dark mode,
 * and its bars are whole pixels wide, as a scanner needs it. A number whose check digit doesn't fit shows
 * a message and no code, since the code of another product is worse than none. A server can draw it, and
 * it needs no script.
 */
export const Barcode = forwardRef<HTMLElement, BarcodeProps>(function Barcode(
  {
    value,
    label,
    format = "code-128",
    height = 64,
    moduleWidth = 2,
    showValue = true,
    valuePosition = "below",
    quietZone = true,
    tone = "ink",
    surface = "white",
    rotate = 0,
    errorLabel,
    ...props
  },
  ref,
) {
  const code = encode(value, format);
  const failed = typeof code === "string";
  return usePart(
    "div",
    "barcode",
    failed
      ? "inline-flex size-fit max-w-xs rounded-(--glowyx-barcode-radius,--theme(--radius-md)) border-(length:--glowyx-line,1px) border-border bg-card px-3 py-2 align-top text-card-foreground"
      : cn(
          // `light` gives the plate the colours of the light mode.
          "light inline-grid size-fit max-w-full shrink-0 place-content-center align-top text-black [print-color-adjust:exact] forced-color-adjust-none",
          // In a box that is too narrow it scrolls, and doesn't make the box or the page wider.
          rotate !== 90 &&
            "grid-cols-[minmax(0,max-content)] overflow-x-auto overflow-y-hidden overscroll-x-contain",
          // In forced colours a white label is as dark as the page.
          surface === "white"
            ? "rounded-(--glowyx-barcode-radius,--theme(--radius-md)) bg-white"
            : "forced-colors:bg-white",
          tones[tone],
        ),
    {
      ...props,
      children: failed ? (
        <InlineMessage data-slot="barcode-error" tone="warning" toneLabel={null}>
          {errorLabel ?? code}
        </InlineMessage>
      ) : (
        <>
          <Bars
            code={code}
            format={format}
            height={Math.max(1, height || 1)}
            unit={Math.max(1, Math.round(moduleWidth) || 1)}
            showValue={showValue}
            above={valuePosition === "above"}
            quietZone={quietZone}
            padded={surface === "white"}
            turned={rotate === 90}
          />
          {inDevelopment() && <BarcodeCheck />}
        </>
      ),
    },
    ref,
    failed ? undefined : { role: "img", "aria-label": `${label}, ${[...code.text].join(" ")}` },
  );
});
