import { cn } from "cn";
import { Button } from "glowyx-ui";
import { guideIcons } from "../generated/guide-icons";
import { arabicFont } from "./arabic-font";

type IconStyle = "outline" | "thin" | "bold" | "solid" | "duotone";
interface Paths {
  tone?: { d: string; opacity: number; width?: number };
  stroke?: { d: string; width: number };
  fill?: string;
}
/** By the drawing's id, then by style. */
export type GuideIcons = Readonly<Record<string, Readonly<Record<IconStyle, Paths>>>>;

const pen = (width: number) =>
  ({
    fill: "none",
    stroke: "currentColor",
    strokeWidth: width,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  }) as const;
const paint = { fill: "currentColor", fillRule: "evenodd" } as const;

function IconArt({ id, look, className }: { id: string; look: IconStyle; className?: string }) {
  const paths = guideIcons[id]?.[look];
  if (!paths) throw new Error(`scripts/docs/pages/guides.ts doesn't write "${id}"`);
  const { tone, stroke, fill } = paths;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={cn("size-12", className)}>
      {tone ? (
        <path {...(tone.width ? pen(tone.width) : paint)} opacity={tone.opacity} d={tone.d} />
      ) : null}
      {stroke ? <path {...pen(stroke.width)} d={stroke.d} /> : null}
      {fill ? <path {...paint} d={fill} /> : null}
    </svg>
  );
}

/** What snippets/icons.tsx draws. The printed code takes its icons from the package, which may not be built yet. */
export function Delivery() {
  return (
    <div className="grid min-h-48 place-items-center rounded-lg border border-border bg-card p-6">
      <div className="flex min-w-0 max-w-full flex-col items-start gap-4">
        <p className="flex items-center gap-2 text-lg">
          <IconArt id="truck" look="duotone" className="size-[1em] text-primary" />
          Arrives on Friday
        </p>
        {/* Its words may break where very large text leaves no room for them. */}
        <Button variant="outline" className="h-auto min-h-10 max-w-full whitespace-normal">
          <IconArt id="calendar" look="outline" className="size-4" />
          Choose another day
        </Button>
      </div>
    </div>
  );
}

/** What each style's component is called. */
const looks: [IconStyle, string][] = [
  ["outline", "CalendarIcon"],
  ["thin", "CalendarThinIcon"],
  ["bold", "CalendarBoldIcon"],
  ["solid", "CalendarSolidIcon"],
  ["duotone", "CalendarDuotoneIcon"],
];

/** One drawing in every style, each over the name to import. */
export function IconStyles() {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(8.5rem,100%),1fr))] rounded-lg border border-border bg-card p-2">
      {looks.map(([look, name]) => (
        <div key={look} className="flex flex-col items-center gap-3 px-1 py-5 text-center">
          <dt className="order-last">
            <code className="block font-mono text-xs wrap-anywhere">{name}</code>
          </dt>
          <dd>
            <IconArt id="calendar" look={look} />
            <span className="sr-only">{look}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** An icon that points along the text, in both directions of reading. */
export function MirroredIcon() {
  return (
    <div className="flex flex-wrap gap-x-12 gap-y-4 rounded-lg border border-border bg-card p-6">
      {(
        [
          ["ltr", "en", "Next page"],
          ["rtl", "ar", "الصفحة التالية"],
        ] as const
      ).map(([dir, lang, words]) => (
        <p
          key={dir}
          dir={dir}
          lang={lang}
          style={dir === "rtl" ? arabicFont : undefined}
          className="flex items-center gap-3 font-medium text-lg"
        >
          {words}
          <IconArt id="arrow-right" look="outline" className="size-7 rtl:-scale-x-100" />
        </p>
      ))}
    </div>
  );
}
