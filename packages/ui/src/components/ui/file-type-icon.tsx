import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { type FileKind, fileKind } from "../../lib/file-kind.js";

export interface FileTypeIconOwnProps {
  /** The file's name, whose ending tells the kind and is shown on the sheet. */
  name?: string | undefined;
  /** The file's MIME type, such as a File's `type`. It counts more than the ending. */
  type?: string | undefined;
  /** The kind, set by hand. Without it, it comes from `name` and `type`. */
  kind?: FileKind | undefined;
  /**
   * A sheet with a folded corner, a sign on a tinted square, or a line icon in the colour of the
   * text. Default `"sheet"`.
   */
  variant?: "sheet" | "tile" | "line" | undefined;
  /** `sm` 20px, `md` 32px, `lg` 48px. They grow with the text. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /**
   * Whether the name's ending is written on it. At `sm`, on a folder and on a line icon there is no
   * room for it. Default `true`.
   */
  showExtension?: boolean | undefined;
  /** The icon's name, for one without the file's name beside it. Without it the icon is hidden from screen readers. */
  label?: string | undefined;
}

export type FileTypeIconProps = FileTypeIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children" | "name" | "type">;

/** The sign of each kind, in lines on a grid of 12, so that nobody has to see the colour. */
const signs: Record<FileKind, string> = {
  document: "M1.75 10.25l.6-2.6L8 2a1.41 1.41 0 0 1 2 2L4.35 9.65ZM7 3l2 2",
  sheet:
    "M2 1.5h8a.5.5 0 0 1 .5.5v8a.5.5 0 0 1-.5.5H2a.5.5 0 0 1-.5-.5V2a.5.5 0 0 1 .5-.5ZM1.5 6h9M6 1.5v9",
  slides: "M1 1.75h10M2 1.75v6h8v-6M6 7.75v3M4 10.75h4",
  pdf: "M6 3C4.8 2 3.2 1.75 1.25 2v7.5C3.2 9.25 4.8 9.5 6 10.5c1.2-1 2.8-1.25 4.75-1V2C8.8 1.75 7.2 2 6 3ZM6 3v7.5",
  image: "M1.25 9.75l3.25-4.5 2.25 3 1.25-1.5 2.75 3ZM8.75 3h.01",
  video: "M3.25 1.75v8.5l7-4.25Z",
  audio:
    "M4.5 9V2.5l5.5-1V8M4.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0ZM10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z",
  archive: "M1.25 1.75h9.5v2.75h-9.5ZM2 4.5v5.75h8V4.5M4.75 7h2.5",
  code: "M4 2.75.9 6 4 9.25M8 2.75 11.1 6 8 9.25",
  data: "M4.5 1.25c-1.5 0-1.75.6-1.75 1.75S2.75 6 1.25 6c1.5 0 1.5 1.85 1.5 3s.25 1.75 1.75 1.75M7.5 1.25c1.5 0 1.75.6 1.75 1.75S9.25 6 10.75 6c-1.5 0-1.5 1.85-1.5 3s-.25 1.75-1.75 1.75",
  font: "M1.75 3.5V1.75h8.5V3.5M6 1.75v8.5M4.5 10.25h3",
  model: "M6 .9l4.5 2.55v5.1L6 11.1 1.5 8.55v-5.1ZM1.5 3.45 6 6l4.5-2.55M6 6v5.1",
  text: "M1.5 2.5h9M1.5 6h6M1.5 9.5h7.5",
  folder: "M1.25 9.75v-7.5h3.5L6 3.75h4.75v6Z",
  other: "M2.5 1h4.25L9.5 3.75V11h-7ZM6.75 1v2.75H9.5",
};

/** Whole classes, because Tailwind finds a class only where it is spelled out. */
const hues = {
  blue: "[--glowyx-file-type-icon-hue:--theme(--color-chart-1)]",
  orange: "[--glowyx-file-type-icon-hue:--theme(--color-chart-2)]",
  yellow: "[--glowyx-file-type-icon-hue:--theme(--color-chart-3)]",
  teal: "[--glowyx-file-type-icon-hue:--theme(--color-chart-4)]",
  plum: "[--glowyx-file-type-icon-hue:--theme(--color-chart-5)]",
  grey: "[--glowyx-file-type-icon-hue:--theme(--color-muted-foreground)]",
};

const hueOf: Record<FileKind, keyof typeof hues> = {
  document: "blue",
  sheet: "teal",
  slides: "yellow",
  pdf: "orange",
  image: "plum",
  video: "orange",
  audio: "plum",
  archive: "yellow",
  code: "blue",
  data: "teal",
  font: "plum",
  model: "orange",
  text: "grey",
  folder: "blue",
  other: "grey",
};

/**
 * What is painted, from the hue. Mixed with the text colour, every chart colour keeps 4.5:1 to the
 * page's colour, which the letters have, in light and dark: yellow alone has 3.2:1.
 */
const paint = [
  "[--glowyx-file-type-icon-ink:color-mix(in_oklab,var(--glowyx-file-type-icon-hue)_75%,--theme(--color-foreground))]",
  "[--glowyx-file-type-icon-paper:color-mix(in_oklab,var(--glowyx-file-type-icon-hue)_calc(10%_+_8%_*_var(--glow-dark,0)),--theme(--color-card))]",
  "[--glowyx-file-type-icon-edge:color-mix(in_oklab,var(--glowyx-file-type-icon-hue)_45%,--theme(--color-card))]",
  "[--glowyx-file-type-icon-letters:--theme(--color-background)]",
  "forced-colors:[--glowyx-file-type-icon-ink:CanvasText] forced-colors:[--glowyx-file-type-icon-paper:Canvas] forced-colors:[--glowyx-file-type-icon-edge:CanvasText] forced-colors:[--glowyx-file-type-icon-letters:Canvas]",
  "[print-color-adjust:exact]",
].join(" ");

/** In units of 32, so that a line icon's lines are 1.5, 2 and 2.4px: they grow slower than the icon. */
const lineWidths = { sm: 2.4, md: 2, lg: 1.6 };

const sizeClasses = {
  sm: "size-(--glowyx-file-type-icon-size,--spacing(5))",
  md: "size-(--glowyx-file-type-icon-size,--spacing(8))",
  lg: "size-(--glowyx-file-type-icon-size,--spacing(12))",
};

const sheet = "M8 2h11l8 8v17a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z";
const fold = "M19 2v5a3 3 0 0 0 3 3h5";
const folderBack = "M3 8a3 3 0 0 1 3-3h6.2a3 3 0 0 1 2.1.9L17 8.5h9a3 3 0 0 1 3 3V24H3Z";
const folderFront = "M3 13h26v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z";
const folderLine =
  "M4 24V8a2.5 2.5 0 0 1 2.5-2.5h5.3a2 2 0 0 1 1.5.7L16 9.5h9.5A2.5 2.5 0 0 1 28 12v12a2.5 2.5 0 0 1-2.5 2.5h-19A2.5 2.5 0 0 1 4 24Z";

/**
 * The ending to write on the sheet, or none: a name such as `.gitignore` has no ending, and more than
 * four letters don't fit. A longer one is left out, because half of it would be another ending.
 */
function endingOf(name: string): string | undefined {
  // As in fileKind: before the end, or before the query of an address. The first that is known counts.
  const found = Array.from(name.trim().matchAll(/([^./\\])\.([^./\\?#\s]+)(?=[?#]|$)/g), (match) =>
    (match[2] ?? "").toUpperCase(),
  );
  const ending = found.find((each) => fileKind(`a.${each}`) !== "other") ?? found[0] ?? "";
  // A year or a version at the end of a name is no ending.
  return [...ending].length <= 4 && /\p{L}/u.test(ending) ? ending : undefined;
}

/** What kind of file something is: a sheet with a sign, a colour and the name's ending. */
export const FileTypeIcon = forwardRef<SVGSVGElement, FileTypeIconProps>(function FileTypeIcon(
  {
    name,
    type,
    kind = fileKind(name, type),
    variant = "sheet",
    size = "md",
    showExtension = true,
    label,
    className,
    ...props
  },
  ref,
) {
  const folder = kind === "folder";
  const roomy = size !== "sm" && variant !== "line" && !folder;
  const ending = showExtension && roomy && name ? endingOf(name) : undefined;

  /** The sign, `side` units wide, from its upper left corner. Its lines are `line` units thick. */
  const sign = (side: number, x: number, y: number, line: number, color?: string) => (
    <path
      data-slot="file-type-icon-sign"
      d={signs[kind]}
      transform={`translate(${x} ${y}) scale(${side / 12})`}
      strokeWidth={(line * 12) / side}
      className={color}
    />
  );
  const letters = (y: number, color: string) => (
    <text
      data-slot="file-type-icon-extension"
      x="16"
      y={y}
      textAnchor="middle"
      stroke="none"
      fontSize={ending && ending.length > 3 ? 6.2 : 7}
      // A page translator would make a word of it, and right-to-left text would turn "7Z" round.
      className={cn("notranslate font-bold font-sans tracking-normal [direction:ltr]", color)}
    >
      {ending}
    </text>
  );
  const ink = "stroke-(--glowyx-file-type-icon-ink)";

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: hidden, or named by its label.
    <svg
      ref={ref}
      data-slot="file-type-icon"
      data-kind={kind}
      data-variant={variant}
      data-size={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn(
        // Browsers leave a colour that is set on an svg as it is in forced colours.
        "shrink-0 select-none forced-colors:text-inherit",
        sizeClasses[size],
        variant !== "line" && [hues[hueOf[kind]], paint],
        className,
      )}
      {...props}
    >
      {variant === "line" && (
        <>
          <path d={folder ? folderLine : sheet} strokeWidth={lineWidths[size]} />
          {!folder && <path d={fold} strokeWidth={lineWidths[size]} />}
          {!folder && kind !== "other" && sign(11, 10.5, 14, lineWidths[size] * 0.85)}
        </>
      )}
      {variant === "tile" && (
        <>
          <rect
            data-slot="file-type-icon-paper"
            x="0.5"
            y="0.5"
            width="31"
            height="31"
            rx="8"
            stroke="none"
            className="fill-(--glowyx-file-type-icon-paper) forced-colors:stroke-(--glowyx-file-type-icon-edge) [rx:calc(var(--radius)*0.5)]"
          />
          {ending ? sign(12, 10, 5.5, 1.5, ink) : sign(16, 8, 8, 1.75, ink)}
          {ending && letters(26.25, "fill-(--glowyx-file-type-icon-ink)")}
        </>
      )}
      {variant === "sheet" && folder && (
        <>
          <path
            data-slot="file-type-icon-back"
            d={folderBack}
            stroke="none"
            className="fill-(--glowyx-file-type-icon-ink)"
          />
          <path
            data-slot="file-type-icon-paper"
            d={folderFront}
            className="fill-(--glowyx-file-type-icon-paper) stroke-(--glowyx-file-type-icon-edge)"
          />
        </>
      )}
      {variant === "sheet" && !folder && (
        <>
          <path
            data-slot="file-type-icon-paper"
            d={sheet}
            strokeWidth="1.25"
            className="fill-(--glowyx-file-type-icon-paper) stroke-(--glowyx-file-type-icon-edge)"
          />
          <path
            data-slot="file-type-icon-fold"
            d={`${fold}Z`}
            strokeWidth="1.25"
            className="fill-(--glowyx-file-type-icon-edge) stroke-(--glowyx-file-type-icon-edge)"
          />
          {kind !== "other" &&
            (ending ? sign(8.5, 11.75, 10, 1.25, ink) : sign(13, 9.5, 13, 1.75, ink))}
          {ending && (
            <rect
              data-slot="file-type-icon-band"
              x="4.375"
              y="20"
              width="23.25"
              height="7.5"
              stroke="none"
              className="fill-(--glowyx-file-type-icon-ink)"
            />
          )}
          {ending && letters(26.2, "fill-(--glowyx-file-type-icon-letters)")}
        </>
      )}
    </svg>
  );
});
