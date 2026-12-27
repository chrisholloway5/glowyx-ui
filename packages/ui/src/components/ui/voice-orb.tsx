"use client";

import { cn } from "cn";
import {
  AudioLinesIcon,
  EllipsisIcon,
  LoaderCircleIcon,
  type LucideIcon,
  MicIcon,
  MicOffIcon,
  Volume2Icon,
} from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { type AudioLevelSource, useAudioLevel } from "../../hooks/use-audio-level.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRunning } from "../../hooks/use-running.js";
import { cobalt, coral, pickColors, sun } from "../../lib/glow.js";

/** What a voice assistant is doing. */
export type VoiceOrbState = "idle" | "connecting" | "listening" | "thinking" | "speaking" | "muted";

type Variant = "glow" | "ring" | "bars" | "dots";
type Size = "sm" | "md" | "lg" | "xl";

export interface VoiceOrbOwnProps {
  /** What it is doing. Default `"idle"`. */
  state?: VoiceOrbState | undefined;
  /**
   * Whose loudness moves it while it listens or speaks: the stream of a microphone or a call, or a player
   * in the page by its ref.
   */
  source?: AudioLevelSource | null | undefined;
  /**
   * How loud it is, from 0 to 1, if you measure it yourself. A function is asked on every frame. Without
   * this and `source` it moves by itself, in a calm rhythm.
   */
  level?: number | (() => number) | undefined;
  /** A glass sphere with lights in it, a line of light, five bars, or a round grid of points. Default `"glow"`. */
  variant?: Variant | undefined;
  /** 32, 72, 144 or 240px. A class such as `size-24` gives another. Default `"md"`. */
  size?: Size | undefined;
  /** Up to three colours. The last one repeats. Default the theme's lights. */
  colors?: readonly string[] | undefined;
  /**
   * Who speaks, such as `"Assistant"`. It makes the orb an image whose name says the state too. Without
   * it, it is decoration.
   */
  label?: string | undefined;
  /** The whole name, from `label` and the state. Default `"Assistant is listening"`. */
  stateLabel?: ((label: string, state: VoiceOrbState) => string) | undefined;
  /** Holds it still. Default `false`. */
  paused?: boolean | undefined;
  /** An icon for the middle, such as a square in a button that stops the answer. */
  children?: ReactNode | undefined;
}

export type VoiceOrbProps = VoiceOrbOwnProps & Omit<PartProps<"span">, keyof VoiceOrbOwnProps>;

/** How a state looks and moves. All of it is numbers, so that one state can turn into another. */
interface Look {
  /** Its size at rest, as a share of the box. */
  size: number;
  /** How bright it is, from 0 to 1. */
  light: number;
  /** 1 is without colour. */
  grey: number;
  /** How far the lights stand from the middle, in percent of the sphere. */
  spread: number;
  /** Turns a second. */
  spin: number;
  /** Beats a second of its own rhythm. */
  beat: number;
  /** How loud it takes itself to be without a sound. */
  hum: number;
  /** What loudness adds to the size. */
  grow: number;
  /** What loudness adds to the spread: less than 0 draws the lights together. */
  push: number;
  /** Whether waves run outward (1) or inward (-1). */
  out: number;
  /** Whether they run round instead. */
  swirl: number;
  /** What is missing of the ring. */
  gap: number;
}

const looks: Readonly<Record<VoiceOrbState, Look>> = {
  // biome-ignore format: a table reads better than sixty lines
  idle: { size: 0.86, light: 0.75, grey: 0, spread: 26, spin: 0.03, beat: 0.2, hum: 0.25, grow: 0.06, push: 0, out: 1, swirl: 0, gap: 0 },
  // biome-ignore format: as above
  connecting: { size: 0.76, light: 0.6, grey: 0.35, spread: 10, spin: 0.5, beat: 0.7, hum: 0.2, grow: 0, push: 0, out: 0, swirl: 1, gap: 0.3 },
  // biome-ignore format: as above
  listening: { size: 0.9, light: 0.9, grey: 0, spread: 30, spin: 0.06, beat: 0.55, hum: 0.45, grow: 0.07, push: -20, out: -1, swirl: 0, gap: 0 },
  // biome-ignore format: as above
  thinking: { size: 0.82, light: 0.85, grey: 0, spread: 36, spin: 0.22, beat: 0.35, hum: 0.4, grow: 0, push: 0, out: 0, swirl: 1, gap: 0 },
  // biome-ignore format: as above
  speaking: { size: 0.88, light: 1, grey: 0, spread: 22, spin: 0.1, beat: 0.8, hum: 0.55, grow: 0.14, push: 18, out: 1, swirl: 0, gap: 0 },
  // biome-ignore format: as above
  muted: { size: 0.8, light: 0.4, grey: 1, spread: 0, spin: 0, beat: 0, hum: 0, grow: 0, push: 0, out: 0, swirl: 0, gap: 0 },
};

/** Seconds in which two thirds of a change are done: after 0.4 all of it. */
const BLEND = 0.12;
/** How fast it follows a sound: up at once, down in peace, so that it doesn't shake. */
const RISE = 0.06;
const FALL = 0.22;
/** The longest step of a frame, in seconds: a pause never makes it jump. */
const LONGEST = 0.05;

const TAU = Math.PI * 2;
const near = (from: number, to: number, delta: number, time: number) =>
  from + (to - from) * (1 - Math.exp(-delta / time));
const share = (value: number) => Math.min(1, Math.max(0, value || 0));

/** Where one orb is now. */
interface Now extends Look {
  level: number;
  /** In turns. */
  turn: number;
  /** In beats. */
  phase: number;
}

const startOf = (state: VoiceOrbState): Now => ({
  ...looks[state],
  level: looks[state].hum,
  turn: 0.08,
  phase: 0.2,
});

/** Its own voice: two slow waves that never quite meet, so that it doesn't tick like a clock. */
const humOf = ({ hum, phase }: Now) =>
  hum * (0.62 + 0.26 * Math.sin(TAU * phase) + 0.12 * Math.sin(TAU * phase * 1.62));

/** Goes on by one frame. Returns whether there is more to come. */
function move(now: Now, state: VoiceOrbState, heard: number | undefined, delta: number): boolean {
  const goal = looks[state];
  let far = 0;
  for (const key of Object.keys(goal) as (keyof Look)[]) {
    now[key] = near(now[key], goal[key], delta, BLEND);
    far = Math.max(far, Math.abs(now[key] - goal[key]));
  }
  now.turn = (now.turn + now.spin * delta) % 1;
  now.phase += now.beat * delta;
  const follows = state === "listening" || state === "speaking";
  const loud = follows && heard !== undefined ? share(heard) : humOf(now);
  now.level = near(now.level, loud, delta, loud > now.level ? RISE : FALL);
  if (goal.spin > 0 || goal.beat > 0 || far > 0.002 || now.level > 0.002) return true;
  Object.assign(now, goal, { level: 0 });
  return false;
}

const round = (value: number) => Math.round(value * 100) / 100;

/** A line round the middle of a drawing of 100 by 100. A voice bends it. */
function ringPath({ size, grow, level, turn, phase, gap, swirl, grey }: Now): string {
  const radius = 44 * (size + grow * level);
  const bend = (1 - grey) * (1 + 6 * level * (1 - 0.5 * swirl));
  const points = 96;
  const drawn = Math.round(points * (1 - gap));
  const line = Array.from({ length: gap < 0.01 ? points : drawn + 1 }, (_, i) => {
    const angle = TAU * (i / points + turn);
    const wave =
      Math.sin(3 * angle + TAU * phase) * 0.5 +
      Math.sin(2 * angle - TAU * phase * 0.7) * 0.3 +
      Math.sin(5 * angle + TAU * phase * 1.3) * 0.2 * (1 - swirl);
    const at = radius - 3 + bend * wave;
    return `${round(50 + at * Math.cos(angle))} ${round(50 + at * Math.sin(angle))}`;
  });
  return `M${line.join("L")}${gap < 0.01 ? "Z" : ""}`;
}

/** A dot. */
const dot = (x: number, y: number, r: number) =>
  `M${round(x - r)} ${round(y)}a${round(r)} ${round(r)} 0 1 0 ${round(2 * r)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-2 * r)} 0`;

/** The heights of the five bars at their loudest. */
const tall = [0.5, 0.8, 1, 0.8, 0.5];

/** Five lines with round ends, side by side. */
function barsPath({ size, grow, level, phase, swirl }: Now): string {
  return tall
    .map((most, i) => {
      const beat = 0.5 + 0.5 * Math.sin(TAU * (phase * 1.5 - i * 0.21));
      // One after another while it works, all together but never alike with a voice.
      const half =
        level * (swirl * 26 * beat ** 3 + (1 - swirl) * 40 * most * (0.55 + 0.45 * beat));
      const x = 50 + (i - 2) * 14 * (size + grow * level);
      return `M${round(x)} ${round(50 - half)}V${round(50 + half + 0.01)}`;
    })
    .join("");
}

/** Points in rings of 1, 6, 12 and 18. */
function dotsPath({ size, grow, level, turn, phase, out, swirl }: Now, rings: number): string {
  let path = "";
  const gap = 43 / rings;
  for (let ring = 0; ring <= rings; ring += 1) {
    const count = ring === 0 ? 1 : ring * 6;
    for (let i = 0; i < count; i += 1) {
      const angle = TAU * (i / count) + (ring % 2) * 0.26;
      const away = ring / rings;
      const wave = 0.5 + 0.5 * Math.cos(TAU * (away * out * 0.8 - phase * Math.abs(out)));
      const sweep = (0.5 + 0.5 * Math.cos(angle - TAU * turn)) ** 2 * away;
      // Smaller towards the edge, so that the whole is a sphere.
      const swell = 0.3 - 0.1 * away + level * ((1 - swirl) * wave + swirl * sweep) * 0.75;
      const at = ring * gap * (size + grow * level) + 0.001;
      path += dot(
        50 + at * Math.cos(angle),
        50 + at * Math.sin(angle),
        gap * 0.42 * Math.min(1, swell),
      );
    }
  }
  return path;
}

const pathOf = (variant: Variant, now: Now, size: Size): string => {
  if (variant === "ring") return ringPath(now);
  if (variant === "bars") return barsPath(now);
  return variant === "dots" ? dotsPath(now, size === "sm" ? 2 : 3) : "";
};

const varsOf = (now: Now) => {
  const { size, light, grey, spread, push, grow, level, turn } = now;
  return {
    "--glowyx-voice-orb-scale": (size + grow * level).toFixed(3),
    "--glowyx-voice-orb-halo": (size + 1.5 * grow * level).toFixed(3),
    "--glowyx-voice-orb-light": light.toFixed(3),
    "--glowyx-voice-orb-grey": grey.toFixed(3),
    "--glowyx-voice-orb-spread": `${(spread + push * level).toFixed(2)}%`,
    "--glowyx-voice-orb-turn": `${turn.toFixed(4)}turn`,
  };
};

/** One loop for all orbs of a page. */
const orbs = new Set<(delta: number) => void>();
let frame = 0;
let last: number | undefined;

function tick(now: number) {
  frame = requestAnimationFrame(tick);
  const delta = last === undefined ? 0 : Math.min(LONGEST, Math.max(0, (now - last) / 1000));
  last = now;
  for (const orb of [...orbs]) orb(delta);
}

function leave(orb: (delta: number) => void) {
  orbs.delete(orb);
  if (orbs.size > 0) return;
  cancelAnimationFrame(frame);
  frame = 0;
  last = undefined;
}

function join(orb: (delta: number) => void) {
  orbs.add(orb);
  if (!frame) frame = requestAnimationFrame(tick);
  return () => leave(orb);
}

// Lengths in cqw are shares of the orb, so that a class can give it any size.
const styles = [
  "[data-slot=voice-orb-drawing]{position:absolute;inset:0;container-type:size;border-radius:50%}",
  "[data-slot=voice-orb-halo]{position:absolute;inset:4%;border-radius:50%;",
  "box-shadow:0 0 16cqw 1cqw var(--glowyx-voice-orb-1),0 3cqw 26cqw 2cqw var(--glowyx-voice-orb-2);",
  "opacity:calc(var(--glowyx-voice-orb-light) * (1 - .8 * var(--glowyx-voice-orb-grey)) * (.26 + .34 * var(--glow-dark,0)));",
  "transform:scale(var(--glowyx-voice-orb-halo))}",
  "[data-slot=voice-orb-sphere]{position:absolute;inset:0;overflow:hidden;border-radius:50%;",
  "background:radial-gradient(circle at 50% 110%,color-mix(in oklab,var(--glowyx-voice-orb-1) 62%,white),color-mix(in oklab,var(--glowyx-voice-orb-1) calc(30% + 34% * var(--glow-dark,0)),color-mix(in oklab,white calc(100% - 78% * var(--glow-dark,0)),black)) 78%);",
  "transform:scale(var(--glowyx-voice-orb-scale));filter:grayscale(var(--glowyx-voice-orb-grey))}",
  "[data-slot=voice-orb-light]{position:absolute;inset:-4%;border-radius:50%;opacity:var(--glowyx-voice-orb-light);",
  "background:radial-gradient(closest-side,var(--glowyx-voice-orb-color),color-mix(in oklab,var(--glowyx-voice-orb-color) 55%,transparent) 45%,transparent);",
  "transform:rotate(calc(var(--glowyx-voice-orb-turn) + var(--glowyx-voice-orb-place))) translateX(var(--glowyx-voice-orb-spread))}",
  "[data-slot=voice-orb-shine]{position:absolute;inset:0;border-radius:50%;opacity:calc(1 - .7 * var(--glowyx-voice-orb-grey));",
  "background:radial-gradient(38% 20% at 50% 13%,rgb(255 255 255 / .8),transparent);",
  "box-shadow:inset 0 1.5cqw 3cqw rgb(255 255 255 / .55),inset 0 -5cqw 12cqw color-mix(in oklab,var(--glowyx-voice-orb-1) 45%,transparent)}",
  "[data-slot=voice-orb-lines]{position:absolute;inset:0;width:100%;height:100%;overflow:visible;",
  "opacity:calc(.45 + .55 * var(--glowyx-voice-orb-light));filter:grayscale(var(--glowyx-voice-orb-grey))}",
].join("");

const between = `color-mix(in oklab, ${cobalt}, ${coral})`;

const sizes: Record<Size, string> = {
  sm: "size-(--glowyx-voice-orb-size,--spacing(8))",
  md: "size-(--glowyx-voice-orb-size,--spacing(18))",
  lg: "size-(--glowyx-voice-orb-size,--spacing(36))",
  xl: "size-(--glowyx-voice-orb-size,--spacing(60))",
};

const icons: Record<VoiceOrbState, LucideIcon> = {
  idle: AudioLinesIcon,
  connecting: LoaderCircleIcon,
  listening: MicIcon,
  thinking: EllipsisIcon,
  speaking: Volume2Icon,
  muted: MicOffIcon,
};

const sentences: Record<VoiceOrbState, (who: string) => string> = {
  idle: (who) => `${who} is ready`,
  connecting: (who) => `${who} is connecting`,
  listening: (who) => `${who} is listening`,
  thinking: (who) => `${who} is thinking`,
  speaking: (who) => `${who} is speaking`,
  muted: (who) => `${who} is muted`,
};

const sentence = (label: string, state: VoiceOrbState) => sentences[state](label);

/** What each drawing is made of. A line has a wider, fainter one behind it: its light. */
const lines = {
  ring: [
    { strokeWidth: 9, opacity: 0.16 },
    { strokeWidth: 2.4, opacity: 1 },
  ],
  bars: [
    { strokeWidth: 15, opacity: 0.12 },
    { strokeWidth: 8, opacity: 1 },
  ],
} as const;

/**
 * The face of a voice assistant: it listens, thinks and speaks. It moves with a sound, or by itself, and
 * never renders for that. Say its state in words nearby too. With `render={<button type="button" />}` it
 * is a button, which then needs an `aria-label` that says what a press does.
 */
export const VoiceOrb = forwardRef<HTMLElement, VoiceOrbProps>(function VoiceOrb(
  {
    state = "idle",
    source,
    level,
    variant = "glow",
    size = "md",
    colors,
    label,
    stateLabel = sentence,
    paused = false,
    children,
    style,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  // As state too: another `render` puts another element in its place, which has to be drawn again.
  const [element, setElement] = useState<HTMLElement | null>(null);
  const ref = useMergedRefs(root, setElement, forwardedRef);
  const gradient = useId();
  const calm = useReducedMotion();
  const running = useRunning(root, paused || calm);
  const meter = useAudioLevel(source, { active: running });

  // What a server draws. From then on the frames write past React, for which it stays the same.
  const [first] = useState(() => ({ vars: varsOf(startOf(state)), now: startOf(state) }));
  const now = useRef<{ at: Now; state: VoiceOrbState } | null>(null);

  const latest = useRef({ level, measured: false });
  useIsomorphicLayoutEffect(() => {
    latest.current = { level, measured: source !== null && source !== undefined };
  });

  useIsomorphicLayoutEffect(() => {
    if (!element) return;
    now.current ??= { at: { ...first.now }, state };
    const own = now.current;
    const written: Record<string, string> = {};
    const paint = () => {
      for (const [name, value] of Object.entries(varsOf(own.at))) {
        if (written[name] === value) continue;
        written[name] = value;
        element.style.setProperty(name, value);
      }
      if (variant === "glow") return;
      const path = pathOf(variant, own.at, size);
      for (const line of element.querySelectorAll("[data-slot=voice-orb-line]"))
        line.setAttribute("d", path);
    };
    if (!running) {
      // Nobody sees it move there, so it is there at once.
      if (own.state !== state) Object.assign(own, { at: startOf(state), state });
      paint();
      return;
    }
    own.state = state;
    paint();
    const step = (delta: number) => {
      const { level, measured } = latest.current;
      const heard =
        typeof level === "function" ? level() : (level ?? (measured ? meter.get() : undefined));
      if (!move(own.at, state, heard, delta)) leave(step);
      paint();
    };
    return join(step);
  }, [element, running, state, variant, size, first, meter]);

  const plain = variant === "glow";
  // Yellow is lost as a fine line on a white page, so the lines go without it.
  const shown = pickColors(colors, plain ? [cobalt, coral, sun] : [cobalt, between, coral]);
  const Icon = icons[state];
  const isImage = label !== undefined && props.render === undefined;

  const drawing = plain ? (
    <>
      <span data-slot="voice-orb-halo" />
      <span data-slot="voice-orb-sphere">
        {shown.map((color, i) => (
          <span
            // Three fixed lights: their order never changes.
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed length, never reordered
            key={i}
            data-slot="voice-orb-light"
            style={
              {
                "--glowyx-voice-orb-color": color,
                "--glowyx-voice-orb-place": `${120 * i}deg`,
              } as CSSProperties
            }
          />
        ))}
        <span data-slot="voice-orb-shine" />
      </span>
    </>
  ) : (
    <svg data-slot="voice-orb-lines" viewBox="0 0 100 100" aria-hidden="true">
      <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="10" y1="15" x2="90" y2="85">
        {shown.map((color, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed length, never reordered
          <stop key={i} offset={i / 2} style={{ stopColor: color }} />
        ))}
      </linearGradient>
      {(variant === "dots" ? [{}] : lines[variant]).map((line, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed length, never reordered
          key={i}
          data-slot="voice-orb-line"
          d={pathOf(variant, first.now, size)}
          strokeLinecap="round"
          strokeLinejoin="round"
          {...(variant === "dots"
            ? { fill: `url(#${gradient})` }
            : { fill: "none", stroke: `url(#${gradient})` })}
          {...line}
        />
      ))}
    </svg>
  );

  return usePart(
    "span",
    "voice-orb",
    cn(
      "relative isolate inline-flex shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 text-foreground [print-color-adjust:exact]",
      // As a button.
      "[&:is(button,a)]:cursor-(--glowyx-cursor-action,pointer) focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      sizes[size],
    ),
    {
      ...props,
      style: {
        ...first.vars,
        "--glowyx-voice-orb-1": shown[0],
        "--glowyx-voice-orb-2": shown[1],
        ...style,
      } as CSSProperties,
      children: (
        <>
          <span
            aria-hidden="true"
            data-slot="voice-orb-drawing"
            className="-z-1 forced-colors:hidden"
          >
            {drawing}
          </span>
          {/* What forced colours leave of it. */}
          <span
            aria-hidden="true"
            data-slot="voice-orb-edge"
            className="absolute inset-0 hidden rounded-full border-2 border-[CanvasText] forced-colors:block"
          />
          <span
            aria-hidden={children === undefined ? "true" : undefined}
            data-slot="voice-orb-icon"
            className={cn(
              "flex size-2/5 items-center justify-center rounded-full [&>svg]:size-3/4",
              // The bars and the points run behind it.
              (variant === "bars" || variant === "dots") && "bg-background/85",
              // Where nothing moves, the icon says the state.
              children === undefined &&
                state !== "muted" &&
                "hidden motion-reduce:flex forced-colors:flex",
            )}
          >
            {children ?? <Icon aria-hidden="true" />}
          </span>
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-voice-orb", precedence: "default" }}>{styles}</style>
        </>
      ),
    },
    ref as unknown as ForwardedRef<HTMLElement>,
    {
      "data-status": state,
      "data-variant": variant,
      "data-size": size,
      ...(isImage && { role: "img" }),
      ...(label !== undefined && { "aria-label": stateLabel(label, state) }),
      ...(label === undefined && props.render === undefined && { "aria-hidden": true }),
    },
  );
});
