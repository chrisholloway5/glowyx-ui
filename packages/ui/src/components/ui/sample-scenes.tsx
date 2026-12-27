import { cn } from "cn";
import {
  ArrowUpIcon,
  BellIcon,
  CalendarIcon,
  ChartColumnIcon,
  CheckIcon,
  CircleCheckIcon,
  GitForkIcon,
  HeartIcon,
  HouseIcon,
  ImageIcon,
  InboxIcon,
  LinkIcon,
  ListIcon,
  type LucideIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  SearchIcon,
  SquareKanbanIcon,
  UserIcon,
  UsersIcon,
  ZapIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

/*
 * Small product pictures, drawn in code: they stand in a template where its owner's screenshots will
 * be. Any such place takes any element, so <SceneBoard /> gives way to an <img> with a width, a
 * height and an alt.
 *
 * How they keep their proportions: the root is a container, and one em inside is a fixed share of its
 * width. Every length is in em, so a picture is the same at 160px and at 1,600px. rem would leave
 * large corners and gaps in a small one.
 *
 * For whoever animates one from outside: its parts have data-slot="sample-scenes-part" and their
 * number in data-part, the lit one has data-lit too, and the editor's cursors have
 * data-slot="sample-scenes-cursor".
 */

export interface SceneOwnProps {
  /**
   * `standard` is 4:3 and `wide` 16:9. Default `"standard"`. A class such as `aspect-auto h-full`
   * makes the picture fill a box instead.
   */
  ratio?: "standard" | "wide" | undefined;
  /** `compact` shows fewer things, twice as large, for tiles and phones. Default `"full"`. */
  density?: "full" | "compact" | undefined;
  /**
   * The number of the part that is lit, from 0 in the order they are read. `null`, or a number that
   * the picture doesn't have, lights nothing. Each scene has a default of its own.
   */
  highlight?: number | null | undefined;
  /**
   * Shows a quarter of the picture at twice the size: the part of its `start` or its `end` that says
   * most. In CSS, `--glowyx-sample-scenes-crop` turns that on (1) and off (0), so
   * `crop="start" className="@md:[--glowyx-sample-scenes-crop:0]"` crops in a narrow container only.
   * Default `null`.
   */
  crop?: "start" | "end" | null | undefined;
  /**
   * What screen readers say. By default it names the scene and what is lit. An empty text hides the
   * picture from them, for one beside words that say the same.
   */
  label?: string | undefined;
}

export type SceneProps = SceneOwnProps & Omit<PartProps<"div">, "children">;

/** Of the scenes that are drawn for a phone as well. */
export type PhoneSceneProps = Omit<SceneProps, "ratio"> & {
  /**
   * `standard` is 4:3, `wide` 16:9, and `phone` 9:19.5: a screen of its own, which fills a phone's
   * frame and keeps the top 6% free for the camera. A phone's screen isn't cropped. Default
   * `"standard"`.
   */
  ratio?: "standard" | "wide" | "phone" | undefined;
};

/** What a drawing knows of what was asked for. */
interface Look {
  ratio: "standard" | "wide" | "phone";
  full: boolean;
  /** How many of its parts it draws. */
  count: number;
  /** The part that is lit, or -1. */
  lit: number;
  /** The attributes of part `i`. */
  part(i: number): { "data-slot": string; "data-part": number; "data-lit"?: "" };
}

interface Scene {
  id: string;
  /** Its name, and what the name adds when a part is lit. */
  name: string;
  litName: string;
  /** The part that is lit by default. */
  highlight: number;
  /** How many parts each picture draws: full, then compact. */
  parts: { standard: [number, number]; wide: [number, number]; phone?: [number, number] };
  /**
   * Where the quarters lie that `crop` shows, as a transform's origin: from the start and from the
   * top. 0% is the first half of the picture, 100% the second. A wide picture may need another top.
   */
  start: [x: string, y: string, wideY?: string];
  end: [x: string, y: string, wideY?: string];
  draw(look: Look): ReactNode;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function warnOfPhoneCrop(id: string) {
  if (warned.has(id)) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned.add(id);
  console.warn(
    `Sample Scenes: the scene "${id}" has ratio="phone", which isn't cropped. Leave crop out, or use density="compact" for larger things.`,
  );
}

const ratios = { standard: "aspect-4/3", wide: "aspect-video", phone: "aspect-[9/19.5]" } as const;

/**
 * One em is 16px on a screen of 960px, or of 480px when compact, and of 376px or 320px on a phone.
 * Below 256px, or below 160px where things are larger, a letter is a speck: words turn into bars.
 * These widths are in px, since the letters don't grow with the reader's text size either.
 */
const sizes = {
  screen: {
    full: "text-[length:calc(100cqw/60)] @max-[256px]:[--glowyx-sample-scenes-bars:1]",
    compact: "text-[length:calc(100cqw/30)] @max-[160px]:[--glowyx-sample-scenes-bars:1]",
  },
  phone: {
    full: "text-[length:calc(100cqw/23.5)] @max-[160px]:[--glowyx-sample-scenes-bars:1]",
    compact: "text-[length:calc(100cqw/20)] @max-[160px]:[--glowyx-sample-scenes-bars:1]",
  },
} as const;

/*
 * What all words and all parts of a drawing have in common stands on the drawing, once: with it on each
 * of them, half of a picture's HTML was these names.
 */

/**
 * Where --glowyx-sample-scenes-bars is 1, words are bars of the same length in their colour, thinned:
 * in a small picture, and people's names in wireframe mode.
 */
const everyWords =
  "**:data-[slot=sample-scenes-words]:bg-[linear-gradient(currentcolor,currentcolor)] **:data-[slot=sample-scenes-words]:bg-size-[100%_calc(var(--glowyx-sample-scenes-bars)*50%)] **:data-[slot=sample-scenes-words]:bg-center **:data-[slot=sample-scenes-words]:bg-no-repeat **:data-[slot=sample-scenes-words]:opacity-[calc(1-var(--glowyx-sample-scenes-bars)*0.6)] **:data-[slot=sample-scenes-words]:[-webkit-text-fill-color:color-mix(in_srgb,transparent_calc(var(--glowyx-sample-scenes-bars)*100%),currentcolor)]";
/** The light goes over from one part to the next. */
const everyPart =
  "**:data-[slot=sample-scenes-part]:transition-[background-color,border-color,box-shadow,color] **:data-[slot=sample-scenes-part]:duration-300 motion-reduce:**:data-[slot=sample-scenes-part]:transition-none";

/** The picture's box and its name. Every scene is this with a drawing in it. */
function useScene(scene: Scene, props: PhoneSceneProps, ref: ForwardedRef<HTMLElement>) {
  const {
    ratio: asked = "standard",
    density = "full",
    highlight = scene.highlight,
    crop = null,
    label,
    ...rest
  } = props;
  const ratio = asked === "phone" && !scene.parts.phone ? "standard" : asked;
  const phone = ratio === "phone";
  if (phone && crop) warnOfPhoneCrop(scene.id);

  const full = density === "full";
  const count = (scene.parts[ratio] ?? scene.parts.standard)[full ? 0 : 1];
  const lit =
    highlight !== null && Number.isInteger(highlight) && highlight >= 0 && highlight < count
      ? highlight
      : -1;
  const name = label ?? (lit < 0 ? scene.name : `${scene.name} ${scene.litName}`);
  const [x, standardY, wideY = standardY] = crop === "end" ? scene.end : scene.start;

  return usePart(
    "div",
    "sample-scenes",
    cn(
      "@container relative isolate w-full select-none overflow-hidden bg-background text-start text-foreground [print-color-adjust:exact]",
      // Read here, where it is the theme's: the drawing below makes it smaller for itself.
      "[--glowyx-sample-scenes-radius:var(--radius)]",
      ratios[ratio],
      crop && !phone && "[--glowyx-sample-scenes-crop:1]",
    ),
    {
      ...rest,
      children: (
        <div
          aria-hidden="true"
          data-slot="sample-scenes-drawing"
          className={cn(
            "[--glowyx-sample-scenes-bars:0] absolute inset-0 flex leading-[1.35] [--radius:min(var(--glowyx-sample-scenes-radius),1.2cqw)]",
            everyWords,
            everyPart,
            sizes[phone ? "phone" : "screen"][density],
            !phone &&
              "origin-[var(--glowyx-sample-scenes-x)_var(--glowyx-sample-scenes-y)] scale-[calc(1+var(--glowyx-sample-scenes-crop,0))] rtl:origin-[calc(100%-var(--glowyx-sample-scenes-x))_var(--glowyx-sample-scenes-y)]",
          )}
          style={
            {
              "--glowyx-sample-scenes-x": x,
              "--glowyx-sample-scenes-y": ratio === "wide" ? wideY : standardY,
            } as CSSProperties
          }
        >
          {scene.draw({
            ratio,
            full,
            count,
            lit,
            part: (i) => ({
              "data-slot": "sample-scenes-part",
              "data-part": i,
              ...(i === lit && { "data-lit": "" as const }),
            }),
          })}
        </div>
      ),
    },
    ref,
    {
      "data-scene": scene.id,
      "data-ratio": ratio,
      "data-density": density,
      ...(name ? { role: "img", "aria-label": name } : { "aria-hidden": true }),
    },
  );
}

// ---- What the drawings are made of.

/** Every box has a slot, or the prebuilt stylesheet doesn't reach it. */
function Box(props: ComponentPropsWithoutRef<"div">) {
  return <div data-slot="sample-scenes-box" {...props} />;
}

function Icon({ of: Drawing, className }: { of: LucideIcon; className?: string }) {
  return (
    <Drawing data-slot="sample-scenes-icon" className={cn("size-[1em] shrink-0", className)} />
  );
}

const nameWords = "in-[.wireframe]:[--glowyx-sample-scenes-bars:1]";

/** One line of words, `name` for a person's. */
function Words({
  name,
  className,
  children,
}: {
  name?: boolean | undefined;
  className?: string | undefined;
  children: string;
}) {
  return (
    <Box
      data-slot="sample-scenes-words"
      className={cn("w-fit max-w-full truncate text-[0.8em]", name && nameWords, className)}
    >
      {/* In a page from right to left, English keeps its full stop at its own end. */}
      <bdi>{children}</bdi>
    </Box>
  );
}

/** A line of text too small to read. It has the colour of the words around it, thinned. */
function Bar({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <Box
      className={cn(
        "h-[0.4em] shrink-0 rounded-full bg-current/15 forced-colors:border",
        className,
      )}
      style={style}
    />
  );
}

/** Somebody's picture: the first letter of their name. */
function Face({ name, className }: { name: string; className?: string }) {
  return (
    <Box
      className={cn(
        "grid size-[1.75em] shrink-0 place-items-center rounded-full bg-current/10 forced-colors:border",
        className,
      )}
    >
      <Words name className="font-medium text-[0.7em]">
        {name.charAt(0)}
      </Words>
    </Box>
  );
}

/** What the lit part looks like: a small one is filled, a wide one tinted. */
const glow =
  "shadow-[0_0_2em_color-mix(in_oklab,var(--glow-1,var(--primary))_45%,transparent)] in-[.wireframe]:shadow-none forced-colors:shadow-none";
const filled = /* @__PURE__ */ cn(
  glow,
  "border-primary bg-primary text-primary-foreground",
  "forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
);
const tinted = /* @__PURE__ */ cn(
  glow,
  "border-primary bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))]",
  "forced-colors:border-[Highlight] forced-colors:outline-[0.15em] forced-colors:outline-[Highlight] forced-colors:outline-solid",
);

const places: [string, LucideIcon][] = [
  ["Today", HouseIcon],
  ["Inbox", InboxIcon],
  ["Board", SquareKanbanIcon],
  ["Calendar", CalendarIcon],
  ["Reports", ChartColumnIcon],
  ["Places", MapPinIcon],
  ["People", UsersIcon],
];

/** The list at the side of a full screen. A compact one has no room for it. */
function Side({ at }: { at: string }) {
  return (
    <Box className="flex w-[11em] shrink-0 flex-col gap-[0.25em] border-border border-e bg-muted/50 p-[1em]">
      <Box className="mb-[1em] flex h-[1.5em] items-center gap-[0.6em]">
        <Box className="size-[1.5em] rounded-md bg-foreground/80 forced-colors:border" />
        <Bar className="w-[4em] bg-current/30" />
      </Box>
      {places.map(([name, icon]) => (
        <Box
          key={name}
          className={cn(
            "flex h-[2em] items-center gap-[0.6em] rounded-md px-[0.5em] text-muted-foreground",
            name === at && "border border-border bg-card font-medium text-foreground",
          )}
        >
          <Icon of={icon} className="size-[0.95em]" />
          <Words>{name}</Words>
        </Box>
      ))}
      <Box className="mt-auto flex items-center gap-[0.6em]">
        <Face name="Ines" />
        <Bar className="w-[4em]" />
      </Box>
    </Box>
  );
}

/** The bar at the top of a screen. */
function Top({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Box className="flex h-[3.25em] shrink-0 items-center gap-[0.75em] border-border border-b bg-card px-[1.25em]">
      <Words className="font-semibold text-[1em]">{title}</Words>
      <Box className="ms-auto flex items-center gap-[0.6em] text-muted-foreground">
        {children ?? (
          <Box className="flex h-[1.75em] w-[7em] items-center gap-[0.4em] rounded-md border border-border px-[0.5em]">
            <Icon of={SearchIcon} className="size-[0.8em]" />
            <Bar className="w-[3em]" />
          </Box>
        )}
      </Box>
    </Box>
  );
}

/** A full screen: the list at the side, the bar at the top and the scene's own part. */
function Screen({
  at,
  title = at,
  full,
  className,
  children,
}: {
  at: string;
  title?: string | undefined;
  full: boolean;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <>
      {full && <Side at={at} />}
      <Box className="flex min-w-0 flex-1 flex-col">
        <Top title={title} />
        <Box className={cn("flex min-h-0 flex-1", className)}>{children}</Box>
      </Box>
    </>
  );
}

const phoneTabs: [string, LucideIcon][] = [
  ["Today", HouseIcon],
  ["Calendar", CalendarIcon],
  ["Reports", ChartColumnIcon],
  ["Chat", MessageCircleIcon],
  ["You", UserIcon],
];

/** A phone's screen. The top 6% of its height, 13cqw, belong to the camera. */
function PhoneScreen({
  at,
  head,
  foot,
  className,
  children,
}: {
  at: string;
  head: ReactNode;
  foot?: ReactNode | undefined;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <Box className="flex min-w-0 flex-1 flex-col pt-[13.5cqw]">
      <Box className="flex min-h-[3.25em] shrink-0 items-center gap-[0.75em] px-[1.25em]">
        {head}
      </Box>
      <Box className={cn("flex min-h-0 flex-1 flex-col px-[1.25em] py-[0.75em]", className)}>
        {children}
      </Box>
      <Box className="shrink-0 border-border border-t bg-card px-[1.25em] pt-[0.75em] pb-[1.75em]">
        {foot ?? (
          <Box className="flex justify-between text-muted-foreground">
            {phoneTabs.map(([name, icon]) => (
              <Box
                key={name}
                className={cn(
                  "grid size-[2.25em] place-items-center rounded-full",
                  name === at && "bg-muted text-foreground forced-colors:border",
                )}
              >
                <Icon of={icon} className="size-[1.35em]" />
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}

const PhoneTitle = ({ children }: { children: string }) => (
  <>
    <Words className="font-semibold text-[1.5em] tracking-tight">{children}</Words>
    <Face name="Ines" className="ms-auto size-[2.25em]" />
  </>
);

// ---- The scenes. What is written in them is made up, and no figure in them can be read as a claim.

const messages: [name: string, subject: string, time: string][] = [
  ["Omar", "Keys for the studio", "9:12"],
  ["Ines", "Room for Thursday", "8:40"],
  ["Priya", "Notes from the walk", "8:05"],
  ["Tomas", "Lunch on the roof", "Mon"],
  ["Aiko", "Paint for the door", "Mon"],
  ["Lena", "Train at half past four", "Sun"],
  ["Rafael", "Pictures of the garden", "Sat"],
  ["Nia", "Chairs for the hall", "Fri"],
];

const inbox: Scene = {
  id: "inbox",
  name: "An inbox",
  litName: "with one message marked",
  highlight: 1,
  parts: { standard: [8, 5], wide: [6, 4] },
  start: ["36%", "0%"],
  end: ["100%", "0%"],
  draw({ full, count, lit, part }) {
    const [from, subject] = messages[Math.max(lit, 0)] ?? ["", ""];
    return (
      <Screen at="Inbox" full={full}>
        <Box
          className={cn(
            "flex min-w-0 flex-1 flex-col gap-[0.25em] p-[0.5em]",
            full && "max-w-[19em] border-border border-e",
          )}
        >
          {messages.slice(0, count).map(([name, subject, time], i) => (
            <Box
              key={name}
              {...part(i)}
              className={cn(
                "flex min-h-0 flex-1 items-center gap-[0.75em] rounded-lg border border-transparent px-[0.75em]",
                i === lit && filled,
              )}
            >
              <Face name={name} className="size-[2.25em]" />
              <Box className="grid min-w-0 flex-1 gap-[0.2em]">
                <Box className="flex items-baseline justify-between gap-[0.5em]">
                  <Words name className="font-medium">
                    {name}
                  </Words>
                  <Words className="shrink-0 text-[0.7em]">{time}</Words>
                </Box>
                <Words>{subject}</Words>
              </Box>
            </Box>
          ))}
        </Box>
        {full && (
          <Box className="flex min-w-0 flex-1 flex-col gap-[1.25em] p-[1.75em]">
            <Words className="font-semibold text-[1.35em] tracking-tight">{subject}</Words>
            <Box className="flex items-center gap-[0.75em]">
              <Face name={from} className="size-[2.25em]" />
              <Box className="grid gap-[0.35em]">
                <Words name className="font-medium">
                  {from}
                </Words>
                <Bar className="w-[7em]" />
              </Box>
            </Box>
            <Lines widths={["95%", "88%", "92%", "60%"]} />
            <Lines widths={["90%", "96%", "42%"]} />
            <Box className="flex gap-[0.75em] text-muted-foreground">
              <Picture className="h-[5em] w-[7em]" />
              <Picture className="h-[5em] w-[7em]" />
            </Box>
            <Box className="mt-auto flex h-[3em] items-center gap-[0.6em] rounded-lg border border-border px-[1em] text-muted-foreground">
              <Bar className="w-[9em]" />
            </Box>
          </Box>
        )}
      </Screen>
    );
  },
};

/** A paragraph too small to read, or not written yet. */
function Lines({ widths, className }: { widths: string[]; className?: string }) {
  return (
    <Box className={cn("grid gap-[0.6em]", className)}>
      {widths.map((width) => (
        <Bar key={width} style={{ width }} />
      ))}
    </Box>
  );
}

function Picture({ className }: { className?: string }) {
  return (
    <Box
      className={cn(
        "grid place-items-center rounded-md bg-current/8 forced-colors:border",
        className,
      )}
    >
      <Icon of={ImageIcon} className="size-[1.25em] opacity-50" />
    </Box>
  );
}

const columns = ["To do", "In hand", "To check", "Done"];

/** By rows, so that a compact board has the first ones: it draws three columns. */
const cards: [column: number, title: string, who: string][] = [
  [0, "Book the hall", "Omar"],
  [1, "Draw the map", "Ines"],
  [2, "Print the signs", "Priya"],
  [0, "Ask for chairs", "Lena"],
  [1, "Hang the lights", "Tomas"],
  [2, "Paint the door", "Nia"],
  [0, "Test the sound", "Aiko"],
  [3, "Pick a date", "Ines"],
  [3, "Find a baker", "Omar"],
  [3, "Order the paper", "Lena"],
  [3, "Count the keys", "Nia"],
  [1, "Plan the walk", "Rafael"],
  [2, "Write the card", "Tomas"],
  [0, "Tell the street", "Priya"],
];

const board: Scene = {
  id: "board",
  name: "A planning board",
  litName: "with one card marked",
  highlight: 1,
  parts: { standard: [14, 6], wide: [10, 5] },
  start: ["36%", "0%"],
  end: ["100%", "0%"],
  draw({ ratio, full, count, lit, part }) {
    const drawn = cards
      .slice(0, count)
      .map(([column, title, who], i) => ({ column, title, who, i }));
    return (
      <Screen
        at="Board"
        title="Open house"
        full={full}
        className={cn("bg-muted/30", full ? "gap-[0.9em] p-[1.25em]" : "gap-[0.6em] p-[0.75em]")}
      >
        {columns.slice(0, full ? 4 : 3).map((name, column) => {
          const own = drawn.filter((card) => card.column === column);
          return (
            <Box key={name} className="flex min-w-0 flex-1 flex-col gap-[0.6em]">
              <Box className="flex h-[1.25em] items-center gap-[0.5em] text-muted-foreground">
                <Words className="font-medium">{name}</Words>
                <Words className="ms-auto text-[0.7em]">{String(own.length)}</Words>
              </Box>
              {own.map(({ title, who, i }) => (
                <Box
                  key={title}
                  {...part(i)}
                  className={cn(
                    "grid gap-[0.6em] rounded-lg border border-border bg-card p-[0.75em]",
                    i === lit && filled,
                  )}
                >
                  {full && ratio === "standard" && (i === 4 || i === 7) && (
                    <Picture className="h-[4em]" />
                  )}
                  <Words className="font-medium">{title}</Words>
                  <Bar className="w-4/5" />
                  {(full || ratio === "standard") && (
                    <Box className="flex items-center justify-between">
                      <Bar className="h-[1em] w-[2.75em] bg-current/10" />
                      <Face name={who} className="size-[1.4em]" />
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          );
        })}
      </Screen>
    );
  },
};

/** The bars' heights in %, and what the week before had. */
const days: [name: string, height: number, before: number][] = [
  ["Mon", 46, 38],
  ["Tue", 62, 50],
  ["Wed", 55, 58],
  ["Thu", 88, 61],
  ["Fri", 70, 66],
  ["Sat", 34, 42],
  ["Sun", 28, 30],
];

/** Read from left to right on every page, as the charts of the library are. */
function Bars({ lit, part, before = false }: Pick<Look, "lit" | "part"> & { before?: boolean }) {
  return (
    <Box dir="ltr" className="relative flex min-h-0 flex-1 flex-col">
      <Box className="relative min-h-0 flex-1">
        <Box className="absolute inset-0 flex flex-col justify-between">
          {["a", "b", "c", "d"].map((line) => (
            <Box key={line} className="border-border border-t" />
          ))}
        </Box>
        <Box className="absolute inset-0 flex items-end gap-[4%] border-border border-b px-[2%]">
          {days.map(([name, height, last], i) => (
            <Box key={name} className="flex h-full min-w-0 flex-1 items-end gap-[8%]">
              {before && (
                <Box
                  className="flex-1 rounded-t-sm bg-[color-mix(in_oklab,var(--muted-foreground)_15%,var(--card))] forced-colors:border"
                  style={{ height: `${last}%` }}
                />
              )}
              <Box
                {...part(i)}
                className={cn(
                  "flex-1 rounded-t-sm bg-[color-mix(in_oklab,var(--muted-foreground)_35%,var(--card))] forced-colors:border",
                  i === lit && filled,
                )}
                style={{ height: `${height}%` }}
              />
            </Box>
          ))}
        </Box>
      </Box>
      <Box className="flex shrink-0 gap-[4%] px-[2%] pt-[0.4em] text-muted-foreground">
        {days.map(([name]) => (
          <Box key={name} className="flex min-w-0 flex-1 justify-center">
            <Words className="text-[0.7em]">{name}</Words>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Box
      className={cn(
        "flex min-w-0 flex-col gap-[0.75em] rounded-lg border border-border bg-card p-[1em]",
        className,
      )}
    >
      {children}
    </Box>
  );
}

/** A line that climbs, with its area. */
function Trend({ className }: { className?: string }) {
  const line = "M0 30 C10 28 14 20 24 21 S38 30 48 24 S62 10 72 13 S90 10 100 4";
  return (
    <svg
      aria-hidden="true"
      data-slot="sample-scenes-trend"
      viewBox="0 0 100 36"
      preserveAspectRatio="none"
      className={cn("min-h-0 w-full flex-1 text-muted-foreground", className)}
    >
      <path d={`${line} V36 H0 Z`} fill="currentColor" opacity="0.12" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

const figures = ["Visits", "Bookings", "Letters"];

const chart: Scene = {
  id: "chart",
  name: "A week's figures as bars",
  litName: "with one day marked",
  highlight: 3,
  parts: { standard: [7, 7], wide: [7, 7], phone: [7, 7] },
  start: ["36%", "50%", "94%"],
  end: ["100%", "50%", "94%"],
  draw({ ratio, full, lit, part }) {
    if (ratio === "phone") {
      return (
        <PhoneScreen at="Reports" head={<PhoneTitle>This week</PhoneTitle>} className="gap-[1em]">
          <Panel className="min-h-0 flex-1">
            <Words className="text-muted-foreground">Visits</Words>
            <Bar className="h-[1.1em] w-[5em] bg-current/60" />
            <Bars lit={lit} part={part} />
          </Panel>
          {figures.slice(full ? 0 : 1).map((name) => (
            <Panel key={name} className="h-[4em] shrink-0 flex-row items-center">
              <Words>{name === "Visits" ? "Calls" : name}</Words>
              <Trend className="ms-auto h-[1.75em] max-w-[6em]" />
              <Bar className="h-[0.75em] w-[2.5em] bg-current/40" />
            </Panel>
          ))}
        </PhoneScreen>
      );
    }
    return (
      <Screen
        at="Reports"
        full={full}
        className={cn("flex-col", full ? "gap-[1em] p-[1.25em]" : "p-[0.75em]")}
      >
        {full && (
          <Box className="flex gap-[1em]">
            {figures.map((name) => (
              <Panel key={name} className="flex-1 gap-[0.6em]">
                <Words className="text-muted-foreground">{name}</Words>
                <Bar className="h-[1.1em] w-[4.5em] bg-current/60" />
                <Bar className="w-[7em]" />
              </Panel>
            ))}
          </Box>
        )}
        <Panel className="min-h-0 flex-1">
          <Words className="font-medium">Visits this week</Words>
          <Bars lit={lit} part={part} before={full} />
        </Panel>
        {full && ratio === "standard" && (
          <Box className="flex h-[10em] gap-[1em]">
            <Panel className="flex-[2]">
              <Words className="font-medium">Bookings</Words>
              <Trend />
            </Panel>
            <Panel className="flex-1 justify-between">
              <Words className="font-medium">From where</Words>
              {["80%", "55%", "40%", "20%"].map((width) => (
                <Bar key={width} className="h-[0.75em]" style={{ width }} />
              ))}
            </Panel>
          </Box>
        )}
      </Screen>
    );
  },
};

/** The day from 0, the hour it begins from the first one drawn, how long it is, its name. */
const meetings: [day: number, from: number, hours: number, title: string][] = [
  [0, 0.25, 1, "Stand-up"],
  [2, 0.75, 1.75, "Walk the site"],
  [1, 2, 1.5, "Lunch with Omar"],
  [3, 0.25, 1.25, "Fit the lights"],
  [4, 2, 1.75, "Open house"],
  [0, 3, 1.75, "Letters"],
  [3, 3.5, 1.5, "Call the baker"],
  [2, 4.25, 1.5, "Sound check"],
  [1, 4.75, 1.25, "Paint"],
  [4, 5, 2, "Hang the pictures"],
  [0, 6, 1.5, "Count the chairs"],
  [2, 6.75, 1, "Pack up"],
];
const hoursOfDay = ["9", "10", "11", "12", "13", "14", "15", "16"];
const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const calendar: Scene = {
  id: "calendar",
  name: "A week's calendar",
  litName: "with one meeting marked",
  highlight: 1,
  parts: { standard: [12, 6], wide: [9, 5], phone: [7, 5] },
  start: ["38%", "0%", "4%"],
  end: ["100%", "0%", "4%"],
  draw({ ratio, full, count, lit, part }) {
    const drawn = meetings.slice(0, count);
    if (ratio === "phone") {
      return (
        <PhoneScreen
          at="Calendar"
          head={<PhoneTitle>Your week</PhoneTitle>}
          className="gap-[0.6em]"
        >
          <Box className="mb-[0.5em] flex shrink-0 justify-between">
            {week.map((name, i) => (
              <Box key={name} className="grid justify-items-center gap-[0.4em]">
                <Words className="text-[0.7em] text-muted-foreground">{name.charAt(0)}</Words>
                <Box
                  className={cn(
                    "grid size-[2.2em] place-items-center rounded-full",
                    i === 2 && "bg-foreground text-background forced-colors:border",
                  )}
                >
                  <Words className="font-medium text-[0.9em]">{String(12 + i)}</Words>
                </Box>
              </Box>
            ))}
          </Box>
          {drawn.map(([, , , title], i) => (
            <Box
              key={title}
              {...part(i)}
              className={cn(
                "flex min-h-0 flex-1 items-center gap-[1em] rounded-lg border border-border bg-card px-[1em]",
                i === lit && filled,
              )}
            >
              <Words className="w-[3em] shrink-0 text-[0.85em]">{`${9 + i}:00`}</Words>
              <Box className="h-1/2 w-px bg-current/25" />
              <Box className="grid min-w-0 flex-1 gap-[0.4em]">
                <Words className="font-medium text-[0.95em]">{title}</Words>
                <Bar className="w-3/5" />
              </Box>
            </Box>
          ))}
        </PhoneScreen>
      );
    }
    const hours = full ? (ratio === "standard" ? 8 : 6) : ratio === "standard" ? 5 : 4;
    return (
      <Screen at="Calendar" title="Your week" full={full} className="flex-col">
        <Box className="flex shrink-0 border-border border-b ps-[2.5em] text-muted-foreground">
          {week.slice(0, 5).map((name) => (
            <Box key={name} className="flex h-[2em] flex-1 items-center justify-center">
              <Words className="font-medium">{name}</Words>
            </Box>
          ))}
        </Box>
        <Box className="relative min-h-0 flex-1">
          <Box className="absolute inset-0 flex flex-col">
            {hoursOfDay.slice(0, hours).map((hour, i) => (
              <Box key={hour} className={cn("flex-1 border-border", i > 0 && "border-t")}>
                <Box className="flex w-[2.5em] justify-center pt-[0.3em] text-muted-foreground">
                  <Words className="text-[0.7em]">{hour}</Words>
                </Box>
              </Box>
            ))}
          </Box>
          <Box className="absolute inset-y-0 start-[2.5em] end-0">
            {[0, 1, 2, 3, 4].map((day) => (
              <Box
                key={day}
                className="absolute inset-y-0 border-border border-s"
                style={{ insetInlineStart: `${day * 20}%` }}
              />
            ))}
            {drawn.map(([day, from, length, title], i) => (
              <Box
                key={title}
                className="absolute w-1/5 p-[0.2em]"
                style={{
                  insetInlineStart: `${day * 20}%`,
                  top: `${(from / hours) * 100}%`,
                  height: `${(length / hours) * 100}%`,
                }}
              >
                <Box
                  {...part(i)}
                  className={cn(
                    "flex h-full flex-col gap-[0.4em] overflow-hidden rounded-md border border-border bg-muted p-[0.45em]",
                    i === lit && filled,
                  )}
                >
                  <Words className="shrink-0 whitespace-normal font-medium text-[0.75em] leading-[1.25]">
                    {title}
                  </Words>
                  {full && <Bar className="w-1/2" />}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Screen>
    );
  },
};

const steps = [
  "Book the hall",
  "Ask for chairs",
  "Draw the map",
  "Print the signs",
  "Write to the street",
  "Test the sound",
  "Buy the flowers",
  "Set the tables",
  "Open the doors",
];

const checklist: Scene = {
  id: "checklist",
  name: "A checklist",
  litName: "with one step marked",
  highlight: 2,
  parts: { standard: [9, 6], wide: [7, 4], phone: [8, 6] },
  start: ["36%", "0%"],
  end: ["100%", "0%"],
  draw({ ratio, full, count, lit, part }) {
    const phone = ratio === "phone";
    const progress = (
      <Box className="mb-[0.4em] flex shrink-0 items-center gap-[0.75em] text-muted-foreground">
        <Box className="h-[0.5em] flex-1 overflow-hidden rounded-full bg-current/15 forced-colors:border">
          <Box
            className="h-full rounded-full bg-foreground/70 forced-colors:bg-[CanvasText]"
            style={{ width: `${(2 / count) * 100}%` }}
          />
        </Box>
        <Words>{`2 of ${count}`}</Words>
      </Box>
    );
    const rows = steps.slice(0, count).map((step, i) => (
      <Box
        key={step}
        {...part(i)}
        className={cn(
          "flex min-h-0 flex-1 items-center gap-[0.75em] rounded-lg border border-border bg-card px-[0.9em]",
          i === lit && tinted,
        )}
      >
        <Box
          className={cn(
            "grid size-[1.25em] shrink-0 place-items-center rounded-full border-[0.1em] border-current/30 in-data-lit:border-primary",
            i < 2 &&
              "border-transparent bg-foreground/70 text-background forced-colors:border-current",
          )}
        >
          {i < 2 && <Icon of={CheckIcon} className="size-[0.8em]" />}
        </Box>
        <Words
          className={cn(
            phone ? "text-[1em]" : "text-[0.85em]",
            i < 2 ? "text-muted-foreground" : "font-medium",
          )}
        >
          {step}
        </Words>
        <Face
          name={cards[i]?.[2] ?? "Ines"}
          className={cn("ms-auto text-muted-foreground", !phone && "size-[1.6em]")}
        />
      </Box>
    ));
    if (phone) {
      return (
        <PhoneScreen at="Today" head={<PhoneTitle>Open house</PhoneTitle>} className="gap-[0.5em]">
          {progress}
          {rows}
        </PhoneScreen>
      );
    }
    return (
      <Screen at="Today" title="Open house" full={full}>
        <Box
          className={cn(
            "flex min-w-0 flex-1 flex-col",
            full ? "gap-[0.6em] p-[1.25em]" : "gap-[0.45em] p-[0.75em]",
          )}
        >
          {progress}
          {rows}
        </Box>
        {full && (
          <Box className="flex w-[15em] shrink-0 flex-col gap-[1.25em] border-border border-s p-[1.25em] text-muted-foreground">
            <Words className="font-medium text-foreground">Notes</Words>
            <Lines widths={["95%", "82%", "90%", "50%"]} />
            <Picture className="h-[8em]" />
            <Words className="font-medium text-foreground">Who helps</Words>
            <Box className="flex gap-[0.4em]">
              {["Ines", "Omar", "Priya", "Lena"].map((name) => (
                <Face key={name} name={name} />
              ))}
            </Box>
          </Box>
        )}
      </Screen>
    );
  },
};

const talk = [
  "Are we still on for Thursday?",
  "Yes, ten at the studio.",
  "Shall I bring the paint samples?",
  "Please, and the blue ones too.",
  "They are packed already.",
  "You are quick. See you there!",
  "See you. I take the early train.",
];

const chat: Scene = {
  id: "chat",
  name: "A conversation",
  litName: "with one message marked",
  highlight: 3,
  parts: { standard: [7, 4], wide: [5, 3], phone: [7, 5] },
  start: ["57%", "50%"],
  end: ["100%", "50%"],
  draw({ ratio, full, count, lit, part }) {
    const phone = ratio === "phone";
    const thread = talk.slice(0, count).map((text, i) => (
      <Box key={text} className={cn("flex items-end gap-[0.6em]", i % 2 === 1 && "justify-end")}>
        {i % 2 === 0 && !phone && <Face name="Omar" className="text-muted-foreground" />}
        <Box
          {...part(i)}
          className={cn(
            "max-w-[80%] rounded-xl border border-border px-[0.9em]",
            full || phone ? "py-[0.55em]" : "py-[0.4em]",
            i % 2 ? "rounded-ee-none bg-card" : "rounded-es-none bg-muted",
            i === lit && filled,
          )}
        >
          <Words className={cn("whitespace-normal", phone ? "text-[1em]" : "text-[0.85em]")}>
            {text}
          </Words>
        </Box>
      </Box>
    ));
    const answer = (
      <Box className="flex h-[2.75em] flex-1 items-center gap-[0.6em] rounded-full border border-border bg-background ps-[1em] pe-[0.4em] text-muted-foreground">
        <Bar className="w-2/5" />
        <Box className="ms-auto grid size-[2em] place-items-center rounded-full bg-foreground/80 text-background forced-colors:border">
          <Icon of={ArrowUpIcon} />
        </Box>
      </Box>
    );
    const head = (
      <>
        <Face name="Omar" className="size-[2.25em]" />
        <Box className="grid gap-[0.3em]">
          <Words name className={cn("font-semibold", phone ? "text-[1.1em]" : "text-[0.9em]")}>
            Omar
          </Words>
          <Bar className="w-[4em]" />
        </Box>
        <Icon of={BellIcon} className="ms-auto text-muted-foreground" />
      </>
    );
    if (phone) {
      return (
        <PhoneScreen
          at="Chat"
          head={head}
          foot={answer}
          className="justify-evenly border-border border-t"
        >
          {thread}
        </PhoneScreen>
      );
    }
    return (
      <>
        {full && (
          <Box className="flex w-[17em] shrink-0 flex-col gap-[0.25em] border-border border-e bg-muted/50 p-[0.75em]">
            <Box className="flex h-[2.5em] items-center px-[0.5em]">
              <Words className="font-semibold text-[1em]">Messages</Words>
            </Box>
            {messages.slice(0, ratio === "wide" ? 6 : 8).map(([name], i) => (
              <Box
                key={name}
                className={cn(
                  "flex h-[3.75em] items-center gap-[0.75em] rounded-lg px-[0.5em]",
                  i === 0 && "border border-border bg-card",
                )}
              >
                <Face name={name} className="size-[2.25em]" />
                <Box className="grid flex-1 gap-[0.45em]">
                  <Words name className="font-medium">
                    {name}
                  </Words>
                  <Bar style={{ width: `${85 - ((i * 17) % 45)}%` }} />
                </Box>
              </Box>
            ))}
          </Box>
        )}
        <Box className="flex min-w-0 flex-1 flex-col">
          <Box className="flex h-[3.5em] shrink-0 items-center gap-[0.75em] border-border border-b bg-card px-[1.25em]">
            {head}
          </Box>
          <Box
            className={cn(
              "flex min-h-0 flex-1 flex-col justify-evenly",
              full ? "px-[1.75em] py-[1em]" : "px-[1em]",
            )}
          >
            {thread}
          </Box>
          <Box className={cn("flex shrink-0", full ? "p-[1.25em] pt-0" : "p-[0.75em] pt-0")}>
            {answer}
          </Box>
        </Box>
      </>
    );
  },
};

const projects: [name: string, state: string, who: string, done: number][] = [
  ["Harbour office", "Open", "Ines", 60],
  ["Reading room", "Waiting", "Omar", 25],
  ["North garden", "Open", "Priya", 80],
  ["Old bakery", "Closed", "Lena", 100],
  ["River path", "Open", "Tomas", 45],
  ["Music school", "Waiting", "Nia", 10],
  ["Corner shop", "Open", "Aiko", 70],
  ["Boat house", "Closed", "Omar", 100],
  ["Roof terrace", "Open", "Rafael", 35],
  ["Tool shed", "Waiting", "Ines", 15],
];

const table: Scene = {
  id: "table",
  name: "A table of projects",
  litName: "with one row marked",
  highlight: 2,
  parts: { standard: [10, 6], wide: [7, 4] },
  start: ["36%", "0%"],
  end: ["100%", "0%"],
  draw({ full, count, lit, part }) {
    const row = "flex items-center gap-[1em] px-[1em]";
    return (
      <Screen
        at="Places"
        title="Projects"
        full={full}
        className={full ? "p-[1.25em]" : "p-[0.75em]"}
      >
        <Box className="flex min-w-0 flex-1 flex-col rounded-lg border border-border bg-card p-[0.25em]">
          <Box className={cn(row, "h-[2.25em] shrink-0 text-muted-foreground")}>
            {["Name", "State", full && "Who", "Done"].map(
              (name) =>
                name && (
                  <Box key={name} className="min-w-0 flex-1">
                    <Words className="text-[0.75em]">{name}</Words>
                  </Box>
                ),
            )}
          </Box>
          {projects.slice(0, count).map(([name, state, who, done], i) => (
            <Fragment key={name}>
              <Box className="border-border border-t" />
              <Box
                {...part(i)}
                className={cn(
                  row,
                  "my-[0.15em] min-h-0 flex-1 rounded-md border border-transparent",
                  i === lit && filled,
                )}
              >
                <Box className="min-w-0 flex-1">
                  <Words className="font-medium">{name}</Words>
                </Box>
                <Box className="flex min-w-0 flex-1">
                  <Box className="flex items-center gap-[0.4em] rounded-full border border-current/20 px-[0.6em] py-[0.1em]">
                    <Box
                      className={cn(
                        "size-[0.45em] shrink-0 rounded-full border border-current",
                        state === "Open" && "bg-current",
                        state === "Closed" && "opacity-40",
                      )}
                    />
                    <Words className="text-[0.7em]">{state}</Words>
                  </Box>
                </Box>
                {full && (
                  <Box className="flex min-w-0 flex-1 items-center gap-[0.5em]">
                    <Face name={who} className="size-[1.5em]" />
                    <Words name>{who}</Words>
                  </Box>
                )}
                <Box className="flex min-w-0 flex-1">
                  <Box className="h-[0.45em] w-4/5 overflow-hidden rounded-full bg-current/15 forced-colors:border">
                    <Box
                      className="h-full rounded-full bg-current/60 forced-colors:bg-[CanvasText] forced-colors:in-data-lit:bg-[HighlightText]"
                      style={{ width: `${done}%` }}
                    />
                  </Box>
                </Box>
              </Box>
            </Fragment>
          ))}
        </Box>
      </Screen>
    );
  },
};

/** Where they stand on the map, in % from its start and its top. */
const stops: [name: string, x: number, y: number][] = [
  ["Harbour office", 24, 30],
  ["Reading room", 56, 42],
  ["North garden", 76, 20],
  ["Old bakery", 34, 70],
  ["Music school", 78, 78],
];

const map: Scene = {
  id: "map",
  name: "A map with five places",
  litName: "and one of them marked",
  highlight: 1,
  parts: { standard: [5, 5], wide: [5, 5] },
  start: ["56%", "30%"],
  end: ["100%", "30%"],
  draw({ full, lit, part }) {
    const place = stops[lit];
    return (
      <>
        {full && (
          <Box className="flex w-[15em] shrink-0 flex-col gap-[0.5em] border-border border-e bg-card p-[1em]">
            <Words className="mb-[0.4em] font-semibold text-[1em]">Places</Words>
            {stops.map(([name], i) => (
              <Box
                key={name}
                className={cn(
                  "flex h-[4em] items-center gap-[0.75em] rounded-lg border border-border px-[0.75em]",
                  i === lit && "border-primary",
                )}
              >
                <Box className="grid size-[1.6em] shrink-0 place-items-center rounded-full bg-current/10 forced-colors:border">
                  <Words className="font-medium text-[0.75em]">{String(i + 1)}</Words>
                </Box>
                <Box className="grid min-w-0 flex-1 gap-[0.4em]">
                  <Words className="font-medium">{name}</Words>
                  <Bar className="w-3/5" />
                </Box>
              </Box>
            ))}
          </Box>
        )}
        <Box className="relative min-w-0 flex-1 overflow-hidden bg-muted">
          <svg
            aria-hidden="true"
            data-slot="sample-scenes-ground"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            fill="none"
            className="absolute inset-0 size-full rtl:-scale-x-100"
          >
            {/* The river, the parks, then the streets. */}
            <path
              data-slot="sample-scenes-line"
              d="M-2 84 C14 78 20 92 38 88 S58 60 74 58 S92 50 102 44"
              strokeWidth="9"
              className="stroke-info/20"
            />
            <path
              data-slot="sample-scenes-line"
              d="M64 8 H90 V32 H70 Q62 32 62 24 Z M6 46 H22 V64 H10 Q6 64 6 58 Z"
              className="fill-success/15"
            />
            <path
              data-slot="sample-scenes-line"
              d="M-2 38 L34 34 L102 38 M24 -2 V50 L34 70 L38 102 M56 -2 L58 60 L78 78 L82 102 M-2 72 L34 70 L78 78 L102 80"
              strokeWidth="2.6"
              className="stroke-card forced-colors:stroke-[CanvasText]"
            />
            <path
              data-slot="sample-scenes-line"
              d="M-2 16 H56 M40 -2 V34 M10 38 V72 M42 52 H102 M88 38 V79 M34 52 L42 52 L46 72 M56 90 H102"
              strokeWidth="1.1"
              className="stroke-card forced-colors:stroke-[CanvasText]"
            />
          </svg>
          {stops.map(([name, x, y], i) => (
            <Box
              key={name}
              className="absolute size-0"
              style={{ insetInlineStart: `${x}%`, top: `${y}%` }}
            >
              <Box
                {...part(i)}
                className={cn(
                  "absolute start-[-1.1em] top-[-1.1em] grid size-[2.2em] place-items-center rounded-full border border-muted-foreground/40 bg-card",
                  i === lit && filled,
                )}
              >
                <Words className="font-semibold">{String(i + 1)}</Words>
              </Box>
            </Box>
          ))}
          {place && (
            <Box
              className={cn("absolute", full ? "w-[11em]" : "w-[8em]")}
              style={{
                insetInlineStart: `calc(${place[1]}% - ${full ? 5.5 : 4}em)`,
                // Above the lower ones, where the picture ends.
                ...(place[2] > 60
                  ? { bottom: `calc(${100 - place[2]}% + 1.75em)` }
                  : { top: `calc(${place[2]}% + 1.75em)` }),
              }}
            >
              <Box className="grid gap-[0.5em] rounded-lg border border-border bg-card p-[0.75em]">
                <Words className="font-medium">{place[0]}</Words>
                <Bar className="w-4/5" />
              </Box>
            </Box>
          )}
        </Box>
      </>
    );
  },
};

const works = ["Harbour", "Window", "Garden", "Stairs", "Roofs", "Letters"];

const profile: Scene = {
  id: "profile",
  name: "A person's profile",
  litName: "with one piece of work marked",
  highlight: 1,
  parts: { standard: [6, 3], wide: [3, 3] },
  start: ["36%", "20%", "0%"],
  end: ["100%", "60%"],
  draw({ ratio, full, count, lit, part }) {
    return (
      <>
        {full && <Side at="People" />}
        <Box className="flex min-w-0 flex-1 flex-col">
          <Box
            className={cn(
              "shrink-0 border-border border-b bg-linear-to-r from-muted to-muted-foreground/25 rtl:bg-linear-to-l",
              full && ratio === "standard" ? "h-[9em]" : "h-[5em]",
            )}
          />
          <Box
            className={cn(
              "flex min-h-0 flex-1 flex-col",
              full ? "gap-[1.5em] px-[2em] pb-[1.5em]" : "gap-[0.9em] px-[1.25em] pb-[1em]",
            )}
          >
            <Box className="flex items-end gap-[1em]">
              <Box
                className={cn(
                  "shrink-0 rounded-full border-[0.25em] border-background bg-background",
                  full ? "-mt-[3em]" : "-mt-[2em]",
                )}
              >
                <Face
                  name="Priya"
                  className={full ? "size-[3em] text-[2em]" : "size-[2.4em] text-[1.75em]"}
                />
              </Box>
              <Box className="grid gap-[0.35em] pb-[0.25em]">
                <Words name className="font-semibold text-[1.25em] tracking-tight">
                  Priya
                </Words>
                <Words className="text-muted-foreground">Draws maps and signs</Words>
              </Box>
              <Box className="ms-auto mb-[0.35em] flex h-[2em] items-center gap-[0.5em] rounded-md border border-border px-[0.9em]">
                <Icon of={MailIcon} className="size-[0.9em]" />
                {full && <Bar className="w-[3em] bg-current/40" />}
              </Box>
            </Box>
            <Box className="flex min-h-0 flex-1 gap-[1.5em]">
              {full && (
                <Box className="flex w-[12em] shrink-0 flex-col gap-[1em] text-muted-foreground">
                  <Lines widths={["96%", "88%", "55%"]} />
                  {[MapPinIcon, LinkIcon, CalendarIcon].map((icon, i) => (
                    <Box
                      key={["place", "link", "day"][i]}
                      className="flex items-center gap-[0.6em]"
                    >
                      <Icon of={icon} className="size-[0.95em]" />
                      <Bar style={{ width: `${60 - i * 9}%` }} />
                    </Box>
                  ))}
                </Box>
              )}
              <Box
                className={cn(
                  "grid min-w-0 flex-1 auto-rows-fr grid-cols-3",
                  full ? "gap-[1em]" : "gap-[0.6em]",
                )}
              >
                {works.slice(0, count).map((name, i) => (
                  <Box
                    key={name}
                    {...part(i)}
                    className={cn(
                      "flex min-w-0 flex-col gap-[0.5em] rounded-lg border border-border bg-card p-[0.5em]",
                      i === lit && filled,
                    )}
                  >
                    <Picture className="min-h-0 flex-1" />
                    <Box className="flex items-center justify-between gap-[0.5em] px-[0.25em]">
                      <Words className="font-medium">{name}</Words>
                      <Icon of={HeartIcon} className="size-[0.8em] opacity-60" />
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </Box>
      </>
    );
  },
};

/** Its middle in % from the start and the top. */
const nodes: [name: string, icon: LucideIcon, x: number, y: number][] = [
  ["Form sent", ZapIcon, 17, 50],
  ["Read it", ListIcon, 50, 22],
  ["Ask Ines", UserIcon, 50, 78],
  ["Write back", MailIcon, 83, 22],
  ["All done", CircleCheckIcon, 83, 78],
];

const flow: Scene = {
  id: "flow",
  name: "A flow of five steps",
  litName: "with one step marked",
  highlight: 1,
  parts: { standard: [5, 5], wide: [5, 5] },
  start: ["26%", "30%"],
  end: ["88%", "30%"],
  draw({ full, lit, part }) {
    return (
      <>
        {full && (
          <Box className="flex w-[4em] shrink-0 flex-col items-center gap-[0.75em] border-border border-e bg-card py-[1em] text-muted-foreground">
            <Box className="mb-[0.75em] size-[1.75em] rounded-md bg-foreground/80 forced-colors:border" />
            {[ZapIcon, GitForkIcon, MailIcon, UserIcon, CalendarIcon].map((icon, i) => (
              <Box
                key={["start", "fork", "mail", "person", "day"][i]}
                className="grid size-[2.25em] place-items-center rounded-md border border-border"
              >
                <Icon of={icon} />
              </Box>
            ))}
          </Box>
        )}
        <Box className="flex min-w-0 flex-1 flex-col">
          <Top title="When a form comes in" />
          <Box className="relative min-h-0 flex-1 bg-[radial-gradient(circle,var(--border)_0.08em,transparent_0.09em)] bg-size-[1.5em_1.5em]">
            <svg
              aria-hidden="true"
              data-slot="sample-scenes-ground"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              fill="none"
              className="absolute inset-0 size-full rtl:-scale-x-100"
            >
              <path
                data-slot="sample-scenes-line"
                d="M17 50 C36 50 30 22 50 22 H83 M17 50 C36 50 30 78 50 78 H83 M83 22 V78"
                stroke="currentColor"
                strokeWidth="0.45"
                className="text-muted-foreground/60 forced-colors:text-[CanvasText]"
              />
            </svg>
            {nodes.map(([name, icon, x, y], i) => (
              <Box
                key={name}
                className={cn(
                  "absolute flex -translate-y-1/2 justify-center",
                  full ? "w-[10em]" : "w-[8.5em]",
                )}
                style={{ insetInlineStart: `calc(${x}% - ${full ? 5 : 4.25}em)`, top: `${y}%` }}
              >
                <Box
                  {...part(i)}
                  className={cn(
                    "flex w-full flex-col gap-[0.75em] rounded-lg border border-border bg-card",
                    full ? "p-[0.9em]" : "p-[0.65em]",
                    i === lit && filled,
                  )}
                >
                  <Box className="flex items-center gap-[0.6em]">
                    <Box className="grid size-[1.75em] shrink-0 place-items-center rounded-md bg-current/10 forced-colors:border">
                      <Icon of={icon} />
                    </Box>
                    <Words className="font-medium">{name}</Words>
                  </Box>
                  {full && <Lines widths={["92%", "64%"]} />}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </>
    );
  },
};

/** The first and the last sentence of each paragraph, and between them the one that can be marked. */
const story: [first: string, marked: string, last: string][] = [
  [
    "The house was quiet in the morning.",
    "Somebody had left the window open.",
    "The curtain moved, and the paper on the table moved with it.",
  ],
  [
    "Nell went down first, with her shoes in her hand.",
    "The key was where the letter said.",
    "It was smaller than she thought, and it was warm.",
  ],
  [
    "Behind the wall the grass stood high.",
    "Nobody had walked there since spring.",
    "A path began beside the well and went on under the trees.",
  ],
];

/** Somebody who is writing: a line in the text, and a flag with their name over it. */
function Cursor({ name, className }: { name: string; className: string }) {
  return (
    <span
      data-slot="sample-scenes-cursor"
      className="relative inline-block h-[1.2em] w-0 align-text-bottom"
    >
      <span
        data-slot="sample-scenes-box"
        className={cn(
          "absolute inset-y-0 start-0 w-[0.12em] forced-colors:bg-[CanvasText]",
          className,
        )}
      />
      <span
        data-slot="sample-scenes-box"
        className={cn(
          "absolute start-0 bottom-full whitespace-nowrap rounded-sm rounded-es-none px-[0.45em] py-[0.05em] font-medium text-[0.7em] text-background leading-[1.4] forced-colors:border",
          className,
        )}
      >
        <span data-slot="sample-scenes-words" className={cn("inline-block", nameWords)}>
          {name}
        </span>
      </span>
    </span>
  );
}

const editor: Scene = {
  id: "editor",
  name: "A page that two people write",
  litName: "with one line marked",
  highlight: 1,
  parts: { standard: [3, 3], wide: [3, 3] },
  start: ["45%", "20%"],
  end: ["100%", "20%"],
  draw({ ratio, full, lit, part }) {
    return (
      <>
        {full && (
          <Box className="flex w-[12em] shrink-0 flex-col gap-[0.25em] border-border border-e bg-muted/50 p-[1em]">
            <Box className="mb-[0.75em] flex h-[1.5em] items-center">
              <Words className="font-semibold text-[0.9em]">Stories</Words>
            </Box>
            {["A door to the garden", "The last ferry", "Two winters", "Snow in May", "Salt"].map(
              (title, i) => (
                <Box
                  key={title}
                  className={cn(
                    "flex h-[2.25em] items-center rounded-md px-[0.6em] text-muted-foreground",
                    i === 0 && "border border-border bg-card font-medium text-foreground",
                  )}
                >
                  <Words>{title}</Words>
                </Box>
              ),
            )}
          </Box>
        )}
        <Box className="flex min-w-0 flex-1 flex-col bg-card">
          <Box
            className={cn(
              "flex shrink-0 items-center gap-[0.75em] border-border border-b px-[1.25em] text-muted-foreground",
              full ? "h-[3.25em]" : "h-[2.5em]",
            )}
          >
            <Bar className="w-[5em]" />
            <Box className="ms-auto flex gap-[0.3em]">
              <Face name="Ada" className="size-[1.6em]" />
              <Face name="Jonas" className="size-[1.6em]" />
            </Box>
          </Box>
          <Box
            className={cn(
              "mx-auto flex min-h-0 w-full flex-1 flex-col",
              full
                ? "max-w-[36em] gap-[1.4em] px-[1em] pt-[2.5em]"
                : "gap-[0.9em] px-[1.75em] pt-[1.1em]",
              !full && ratio === "standard" && "gap-[1.4em] pt-[1.75em]",
            )}
          >
            <Words
              className={cn(
                "font-semibold tracking-tight",
                full ? "text-[1.9em]" : "text-[1.35em]",
              )}
            >
              A door to the garden
            </Words>
            {story.map(([first, marked, last], i) => (
              <Box
                key={first}
                className={cn("leading-[1.75]", full ? "text-[0.95em]" : "text-[0.8em]")}
              >
                <bdi>
                  <span data-slot="sample-scenes-words" className="box-decoration-clone">
                    {first}
                  </span>
                  {i === 0 && (
                    <Cursor
                      name="Jonas"
                      className="bg-[color-mix(in_oklab,var(--chart-4)_75%,var(--foreground))]"
                    />
                  )}
                  {i === 1 && (
                    <Cursor
                      name="Ada"
                      className="bg-[color-mix(in_oklab,var(--chart-2)_85%,var(--foreground))]"
                    />
                  )}{" "}
                  <span
                    {...part(i)}
                    className={cn(
                      "rounded-sm box-decoration-clone",
                      i === lit &&
                        "bg-primary/15 forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
                    )}
                  >
                    <span data-slot="sample-scenes-words" className="box-decoration-clone">
                      {marked}
                    </span>
                  </span>
                  {full && (
                    <span data-slot="sample-scenes-words" className="box-decoration-clone">
                      {` ${last}`}
                    </span>
                  )}
                </bdi>
              </Box>
            ))}
            {full && ratio === "standard" && (
              <>
                <Lines widths={["98%", "91%", "95%", "38%"]} />
                <Lines widths={["92%", "97%", "60%"]} />
              </>
            )}
          </Box>
        </Box>
      </>
    );
  },
};

// Marked as pure, so that an app brings only the scenes it uses: about 3 kB for one, 11 kB for all.

/** An inbox: its messages are the parts. The one that is lit is open beside the list. */
export const SceneInbox = /* @__PURE__ */ forwardRef<HTMLElement, SceneProps>(
  function SceneInbox(props, ref) {
    return useScene(inbox, props, ref);
  },
);

/** A planning board: its cards are the parts, row by row. */
export const SceneBoard = /* @__PURE__ */ forwardRef<HTMLElement, SceneProps>(
  function SceneBoard(props, ref) {
    return useScene(board, props, ref);
  },
);

/** A week's figures as bars: the seven days are the parts. */
export const SceneChart = /* @__PURE__ */ forwardRef<HTMLElement, PhoneSceneProps>(
  function SceneChart(props, ref) {
    return useScene(chart, props, ref);
  },
);

/** A week with its meetings, which are the parts. On a phone, a list of them. */
export const SceneCalendar = /* @__PURE__ */ forwardRef<HTMLElement, PhoneSceneProps>(
  function SceneCalendar(props, ref) {
    return useScene(calendar, props, ref);
  },
);

/** A checklist: its steps are the parts. The first two are done. */
export const SceneChecklist = /* @__PURE__ */ forwardRef<HTMLElement, PhoneSceneProps>(
  function SceneChecklist(props, ref) {
    return useScene(checklist, props, ref);
  },
);

/** A conversation between two people: its messages are the parts. */
export const SceneChat = /* @__PURE__ */ forwardRef<HTMLElement, PhoneSceneProps>(
  function SceneChat(props, ref) {
    return useScene(chat, props, ref);
  },
);

/** A table of projects: its rows are the parts. */
export const SceneTable = /* @__PURE__ */ forwardRef<HTMLElement, SceneProps>(
  function SceneTable(props, ref) {
    return useScene(table, props, ref);
  },
);

/** A town with five places, which are the parts. The one that is lit has its name below it. */
export const SceneMap = /* @__PURE__ */ forwardRef<HTMLElement, SceneProps>(
  function SceneMap(props, ref) {
    return useScene(map, props, ref);
  },
);

/** Somebody's page: the works they show are the parts. */
export const SceneProfile = /* @__PURE__ */ forwardRef<HTMLElement, SceneProps>(
  function SceneProfile(props, ref) {
    return useScene(profile, props, ref);
  },
);

/** Five steps that follow one another by themselves, which are the parts. */
export const SceneFlow = /* @__PURE__ */ forwardRef<HTMLElement, SceneProps>(
  function SceneFlow(props, ref) {
    return useScene(flow, props, ref);
  },
);

/** A page that two people write: one line in each of its three paragraphs is a part. */
export const SceneEditor = /* @__PURE__ */ forwardRef<HTMLElement, SceneProps>(
  function SceneEditor(props, ref) {
    return useScene(editor, props, ref);
  },
);
