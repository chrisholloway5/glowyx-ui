import { within } from "./effect-numbers.js";
import { cobalt, coral, sun } from "./glow.js";

/*
 * One canvas for the whole page: made at the first shot, shared by all that follow, and gone with the
 * last piece. So it lives in this module and in no component, which could be unmounted in mid-shower.
 */

export type ConfettiPreset = "burst" | "sides" | "rain" | "fireworks";
export type ConfettiShape = "paper" | "dot" | "streamer";

export interface ConfettiOptions {
  /**
   * `burst` flies up from one point, `sides` from both lower corners, `rain` falls from the top, and
   * `fireworks` are three bursts in the air. Default `"burst"`.
   */
  preset?: ConfettiPreset | undefined;
  /**
   * Where a `burst` begins: an element or a ref to one, or a place in the window as fractions of its width
   * and its height. Default the middle, also for an element that is gone.
   */
  from?:
    | Element
    | { readonly current: Element | null }
    | { x: number; y: number }
    | null
    | undefined;
  /** How many pieces, up to 400 on the page at once. Default `90`. */
  count?: number | undefined;
  /** Any CSS colours. Default: the theme's three lights and two of its chart colours. */
  colors?: readonly string[] | undefined;
  /** What flies. Default all three; `fireworks` have no streamers. */
  shapes?: readonly ConfettiShape[] | undefined;
  /** How wide a `burst` opens, in degrees. Each of the two `sides` opens half as wide. Default `70`. */
  spread?: number | undefined;
  /** How long `rain` falls, in seconds, from 1 to 5. Default `4`. */
  duration?: number | undefined;
}

/** The most pieces that fly at once, whoever sent them. */
const MOST = 400;
/** The most seconds that a piece flies, but in rain. */
const LONGEST = 4;
/** The seconds in which a piece fades at its end. */
const FADE = 0.5;
/** How fast the air takes the push out of a piece, as a share for each second. */
const DRAG = 2.4;

const defaults = [
  cobalt,
  coral,
  sun,
  "var(--chart-4, oklch(0.6 0.09 195))",
  "var(--chart-5, oklch(0.42 0.14 330))",
];

/** Where the three bursts of `fireworks` are, as shares of the window. */
const bursts = [
  [0.28, 0.34],
  [0.72, 0.26],
  [0.5, 0.42],
] as const;

/** A piece as it was thrown. Where it is at any moment follows from this alone, whatever the frame rate. */
interface Piece {
  shape: ConfettiShape;
  /** Which of the shower's inks it has. */
  ink: number;
  size: number;
  /** Where it begins, and how fast, in pixels of the window at the shot. */
  x: number;
  y: number;
  right: number;
  down: number;
  /** How fast it falls once the push is gone. */
  fall: number;
  /** When it begins and how long it flies, in seconds of its shower. */
  after: number;
  life: number;
  /** Its flutter and its turning in the plane: where each begins, and how much it changes in a second. */
  tilt: number;
  tilts: number;
  turn: number;
  turns: number;
}

/** The two sides of a colour. */
type Ink = readonly [front: string, back: string];

interface Shower {
  /** The preset and its place, to know a second shot of the same. */
  name: string;
  pieces: Piece[];
  inks: Ink[];
  /** Whether light catches on the edges. */
  dark: boolean;
  width: number;
  height: number;
  begin: number;
  length: number;
  done: Promise<void>;
  end: () => void;
}

interface Stage {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  showers: Shower[];
  frame: number;
  /** Showers of the present frame. */
  fresh: Shower[];
}

let stage: Stage | null = null;

const random = (low: number, high: number) => low + Math.random() * (high - low);
const pick = <T>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)] as T;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

const asksForLess = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The point that a burst begins at, as fractions of the window. */
function originOf(from: ConfettiOptions["from"]): { x: number; y: number } {
  const place = from && "current" in from ? from.current : from;
  if (place && "x" in place && "y" in place && !("nodeType" in place)) {
    return { x: within(place.x, 0, 1, 0.5), y: within(place.y, 0, 1, 0.5) };
  }
  const element = place as Element | null | undefined;
  const box = element?.isConnected ? element.getBoundingClientRect() : undefined;
  if (!box || (!box.width && !box.height)) return { x: 0.5, y: 0.5 };
  return {
    x: within((box.left + box.width / 2) / window.innerWidth, 0, 1, 0.5),
    y: within((box.top + box.height / 2) / window.innerHeight, 0, 1, 0.5),
  };
}

/** The pieces of a shower. The heights are shares of the window's, so that it fills a phone as it does a wall. */
function throwPieces(
  count: number,
  options: ConfettiOptions,
  at: { x: number; y: number },
): Piece[] {
  const { preset = "burst", shapes, spread: open = 70, duration = 4 } = options;
  const { innerWidth: width, innerHeight: height } = window;
  const wanted: readonly ConfettiShape[] = shapes?.length
    ? shapes
    : ["paper", "paper", "dot", "streamer"];
  const allowed = preset === "fireworks" ? wanted.filter((shape) => shape !== "streamer") : wanted;
  const spread = within(open, 0, 360, 70);
  const time = within(duration, 1, 5, 4);

  return Array.from({ length: count }, (_, i) => {
    const piece: Piece = {
      shape: allowed.length > 0 ? pick(allowed) : "paper",
      ink: i,
      size: random(8, 13),
      x: at.x * width,
      y: at.y * height,
      right: 0,
      down: 0,
      fall: height * random(0.13, 0.24),
      after: 0,
      life: random(2.4, LONGEST - 0.4),
      tilt: random(0, 2 * Math.PI),
      // Never more than two turns a second, front and back: what flickers faster can bring on a fit.
      tilts: radians(random(180, 600)) * pick([-1, 1]),
      turn: random(0, 2 * Math.PI),
      turns: radians(random(20, 120)) * pick([-1, 1]),
    };
    if (preset === "rain") {
      const down = height * random(0.3, 0.5);
      const life = Math.min(time, (height + 40) / down);
      // It falls as fast from the first moment on.
      const falling = { x: random(0, width), y: -20, down, fall: down, life };
      return Object.assign(piece, falling, { after: random(0, time - life) });
    }
    let angle = -90 + random(-spread / 2, spread / 2);
    // From lower down it has further to go. Little of it leaves over the top.
    let push = height * random(0.4, 1) * (0.6 + 1.4 * at.y);
    if (preset === "sides") {
      const isLeft = i % 2 === 0;
      piece.x = isLeft ? 0 : width;
      piece.y = height;
      angle = -90 + (isLeft ? 30 : -30) + random(-spread / 4, spread / 4);
      push = height * random(1, 2.6);
    } else if (preset === "fireworks") {
      const burst = i % 3;
      const [x, y] = bursts[burst] as (typeof bursts)[number];
      piece.x = width * x;
      piece.y = height * y;
      piece.after = burst * 0.45;
      piece.life = random(1.8, LONGEST - 1);
      angle = random(0, 360);
      push = Math.min(width, height) * random(0.2, 1);
    }
    piece.right = Math.cos(radians(angle)) * push;
    piece.down = Math.sin(radians(angle)) * push;
    return piece;
  });
}

/** The colours as the page has them at this moment, each with a lighter back. */
function inksFor(canvas: HTMLCanvasElement, colors: readonly string[] | undefined): Ink[] {
  const css = getComputedStyle(canvas);
  return (colors?.length ? colors : defaults).map((color) => {
    canvas.style.color = "";
    canvas.style.color = color;
    const front = css.color;
    // A browser that can't mix colours leaves the style as it was.
    canvas.style.color = `color-mix(in oklab, ${front} 55%, white)`;
    return [front, css.color];
  });
}

/**
 * Puts the canvas above everything, also above a dialog of the browser's own, which no z-index reaches. It
 * is done with the first frame of each shot, when a dialog that opened in the same handler is there.
 */
function raise(canvas: HTMLCanvasElement) {
  if (!canvas.isConnected) document.body.append(canvas);
  if (typeof canvas.showPopover !== "function") return;
  if (canvas.popover) canvas.hidePopover();
  canvas.popover = "manual";
  canvas.showPopover();
}

function fit(canvas: HTMLCanvasElement): number {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const [width, height] = [window.innerWidth, window.innerHeight].map((side) =>
    Math.round(side * ratio),
  ) as [number, number];
  // Setting either empties the canvas.
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return ratio;
}

function drawPiece(
  context: CanvasRenderingContext2D,
  piece: Piece,
  ink: Ink,
  time: number,
  dark: boolean,
) {
  const { shape, size } = piece;
  const tilt = piece.tilt + piece.tilts * time;
  const facing = Math.cos(tilt);
  context.fillStyle = context.strokeStyle = ink[facing < 0 ? 1 : 0];
  context.beginPath();
  if (shape === "streamer") {
    // A ribbon that a wave runs through.
    for (let i = 0; i <= 12; i++) {
      context.lineTo((i - 6) * size * 0.35, Math.sin(i * 0.9 + tilt) * size * 0.35);
    }
    context.lineWidth = size * 0.35;
    context.stroke();
    return;
  }
  // Seen from the edge it is still a line, as paper is.
  context.scale(1, Math.max(0.08, Math.abs(facing)));
  if (shape === "dot") context.arc(0, 0, size * 0.5, 0, 2 * Math.PI);
  else context.rect(-size * 0.5, -size * 0.35, size, size * 0.7);
  context.fill();
  if (!dark) return;
  context.strokeStyle = ink[1];
  context.lineWidth = 0.75;
  context.stroke();
}

function draw(now: number) {
  if (!stage) return;
  const { canvas, context, showers, fresh } = stage;
  if (asksForLess()) return stop();
  if (fresh.length > 0) raise(canvas);
  stage.fresh = [];
  const ratio = fit(canvas);
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (const shower of [...showers]) {
    // A frame's clock may stand before the moment of the shot.
    const time = Math.max(0, now - shower.begin) / 1000;
    if (time >= shower.length) {
      showers.splice(showers.indexOf(shower), 1);
      shower.end();
      continue;
    }
    // A window that has changed its size keeps the pieces where they were in it.
    const [wide, high] = [window.innerWidth / shower.width, window.innerHeight / shower.height];
    for (const piece of shower.pieces) {
      const own = time - piece.after;
      if (own < 0 || own > piece.life) continue;
      const pushed = (1 - Math.exp(-DRAG * own)) / DRAG;
      const x =
        piece.x + piece.right * pushed + Math.sin(piece.tilt + own * 1.7) * piece.size * 1.5;
      const y = piece.y + (piece.down - piece.fall) * pushed + piece.fall * own;
      context.setTransform(ratio, 0, 0, ratio, x * wide * ratio, y * high * ratio);
      context.rotate(piece.turn + piece.turns * own);
      context.globalAlpha = Math.min(1, (piece.life - own) / FADE);
      drawPiece(
        context,
        piece,
        shower.inks[piece.ink % shower.inks.length] as Ink,
        own,
        shower.dark,
      );
    }
  }
  if (showers.length === 0) return stop();
  stage.frame = requestAnimationFrame(draw);
}

/** Takes the canvas away, and says of all that flew that it is over. */
function stop() {
  if (!stage) return;
  const { canvas, frame, showers } = stage;
  stage = null;
  cancelAnimationFrame(frame);
  document.removeEventListener("visibilitychange", leave);
  canvas.remove();
  for (const { end } of showers) end();
}

/** Nobody sees the rest of a shower in a tab that is hidden. */
function leave() {
  if (document.hidden) stop();
}

function setUp(): Stage | null {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return null;
  canvas.setAttribute("data-glowyx-confetti", "");
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "glowyx print:hidden";
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    zIndex: "var(--glowyx-layer-top, 2147483647)",
    width: "100%",
    height: "100%",
    margin: "0",
    padding: "0",
    border: "0",
    background: "none",
    pointerEvents: "none",
    // A theme that fades its colours would give a half-changed one.
    transition: "none",
    forcedColorAdjust: "none",
  });
  document.body.append(canvas);
  document.addEventListener("visibilitychange", leave);
  return { canvas, context, showers: [], frame: requestAnimationFrame(draw), fresh: [] };
}

/**
 * Throws confetti over the page, from any handler, and is fulfilled when the last piece is gone. With
 * reduced motion, in a hidden tab and on a server nothing flies, and it is fulfilled at once: so never let
 * it be the only sign that something went well.
 */
export function fireConfetti(options: ConfettiOptions = {}): Promise<void> {
  if (typeof document === "undefined" || document.hidden || asksForLess()) return Promise.resolve();
  const { preset = "burst" } = options;
  const at = preset === "burst" ? originOf(options.from) : { x: 0.5, y: 0.5 };
  const name = `${preset} ${at.x} ${at.y}`;
  // Two shots of one thing at one moment are one: a click on a label comes a second time, on its field.
  const same = stage?.fresh.find((shower) => shower.name === name);
  if (same) return same.done;

  const flying = stage?.showers.reduce((sum, { pieces }) => sum + pieces.length, 0) ?? 0;
  const count = Math.min(MOST - flying, Math.round(within(options.count ?? 90, 0, MOST, 90)));
  if (count <= 0) return Promise.resolve();
  stage ??= setUp();
  if (!stage) return Promise.resolve();

  const pieces = throwPieces(count, options, at);
  let end = () => {};
  const done = new Promise<void>((resolve) => {
    end = resolve;
  });
  const shower: Shower = {
    name,
    pieces,
    inks: inksFor(stage.canvas, options.colors),
    dark: getComputedStyle(stage.canvas).getPropertyValue("--glow-dark").trim() === "1",
    width: window.innerWidth,
    height: window.innerHeight,
    begin: performance.now(),
    length: Math.max(...pieces.map(({ after, life }) => after + life)),
    done,
    end,
  };
  stage.showers.push(shower);
  stage.fresh.push(shower);
  return done;
}
