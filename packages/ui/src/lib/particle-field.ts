/**
 * The dust and the light of Particles, without React: where each speck is, how warm the light has
 * left it, and the picture on the canvas.
 */

export interface FieldOptions {
  /** How many specks, as a multiplier: above 0 and finite. */
  density: number;
  /** How fast the dust and the light move, as a multiplier: above 0 and finite. */
  speed: number;
  /** The light follows a mouse or pen over the parent element. */
  interactive: boolean;
  /** Nothing moves: no frames run, so new specks show at once. */
  still: boolean;
}

export interface Field {
  /** Reads the theme's colours, and draws if one has changed. */
  look(): void;
  /** Adds up the seconds, and moves and draws when there are enough for a picture. */
  advance(delta: number): void;
  /** Takes new options and draws once, so that a change shows while nothing moves. */
  set(options: FieldOptions): void;
  destroy(): void;
}

export interface Speck {
  /** Place, as fractions of the box. */
  u: number;
  v: number;
  /** Radius, in pixels. */
  r: number;
  /** Heading at rest and the phase of its wandering, in radians. */
  angle: number;
  phase: number;
  /** Pixels a second. */
  pace: number;
}

/** A speck in the field: how warm it is, and how far it has faded in, each from 0 to 1. */
interface Grain extends Speck {
  heat: number;
  seen: number;
}

/** Specks in the server's picture. */
export const STILL = 36;
/** A halo's share of its speck's opacity. */
export const HALO = 0.28;
/** How the light and every halo fade from the middle out. */
export const FALLOFF: readonly (readonly [at: number, opacity: number])[] = [
  [0, 1],
  [0.2, 0.8],
  [0.4, 0.47],
  [0.6, 0.2],
  [0.8, 0.05],
  [1, 0],
];

/** Where the light starts, as fractions of the box. Its CSS has the same place. */
const START = [0.7, 0.34] as const;
/**
 * Where the light was 0, 1, … 8 seconds before the still picture. Written down, because Math.cos may
 * differ in its last digit between a server and a browser.
 */
const PATH: readonly (readonly [u: number, v: number])[] = [
  START,
  [0.6, 0.24],
  [0.5, 0.18],
  [0.39, 0.19],
  [0.29, 0.26],
  [0.22, 0.38],
  [0.16, 0.51],
  [0.14, 0.64],
  [0.15, 0.74],
];
/** For a canvas that can't read the theme's own colours. */
const PLAIN = ["#0c0f16", "#3a6bf5", "#ff6f57", "#f3d13c"] as const;
/** Weights below this are not drawn. */
const FAINT = 0.02;
/** Seconds between two pictures: about 30 a second, between which a speck moves less than half a pixel. */
const PICTURE = 0.03;
/** Milliseconds between two looks at the theme while attributes keep changing. */
const LOOKS = 250;
/** How far outside the box a speck goes before it comes back on the other side, as a share of it. */
const MARGIN = 0.02;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const frac = (value: number) => value - Math.floor(value);

function smoothstep(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

/** A number from 0 to 1. Whole-number maths, so that every engine and the server agree. */
function hash(i: number, salt: number): number {
  let n = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}

/** Speck number `i`, the same on the server and in the browser. Any first few are spread evenly. */
export function speck(i: number): Speck {
  const size = hash(i, 0);
  return {
    u: frac(0.5 + (i + 1) * 0.7548776662 + 0.09 * hash(i, 1)),
    v: frac(0.5 + (i + 1) * 0.569840291 + 0.09 * hash(i, 2)),
    r: 0.8 + 1.2 * size * size,
    angle: hash(i, 3) * 2 * Math.PI,
    phase: hash(i, 4) * 2 * Math.PI,
    pace: 3 + 5 * size,
  };
}

/**
 * The weights of the three colours and of grey, in that order, for a speck this warm. Two colours
 * cross over in a narrow band, so there is hardly any purple between them.
 */
export function shade(heat: number): [number, number, number, number] {
  const lit = smoothstep(0.62, 0.7, heat);
  const cooling = smoothstep(0.3, 0.38, heat);
  const warm = smoothstep(0.04, 0.16, heat);
  return [lit, cooling * (1 - lit), warm * (1 - cooling), 1 - warm];
}

/** How far the light reaches, in pixels. */
const reach = (width: number, height: number) => clamp(0.26 * Math.max(width, height), 120, 340);
/** How much of the light gets to a speck, by its distance as a share of the reach. */
const glow = (distance: number) => 1 - smoothstep(0.55, 1, distance);

/** Warmth in the still picture. The box is 960 × 480 unless given. */
export function stillHeat(u: number, v: number, width = 960, height = 480): number {
  const far = reach(width, height);
  return PATH.reduce((heat, [atU, atV], second) => {
    // Not Math.hypot, which may round otherwise in another engine.
    const [x, y] = [(u - atU) * width, (v - atV) * height];
    const cooled = clamp(1 - (second - 1.4) / 6, 0, 1);
    return Math.max(heat, glow(Math.sqrt(x * x + y * y) / far) * cooled);
  }, 0);
}

/** Where the light wanders to, `t` seconds after the start. */
const wander = (t: number) =>
  [0.5 + 0.36 * Math.cos(0.3 * t - 0.982), 0.48 + 0.3 * Math.sin(0.46 * t - 0.485)] as const;

/** The share of a gap that is closed in `dt` seconds. */
const eased = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** A place that has left the box on one side, back on the other. */
const wrapped = (place: number) =>
  frac((place + MARGIN) / (1 + 2 * MARGIN)) * (1 + 2 * MARGIN) - MARGIN;

/** A soft disc of one colour. An image, because Safari's canvas has no `filter`. */
function haloOf(page: Document, colour: CanvasRenderingContext2D["fillStyle"]): HTMLCanvasElement {
  const image = page.createElement("canvas");
  image.width = 32;
  image.height = 32;
  const context = image.getContext("2d");
  if (!context) return image;
  const fade = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  for (const [at, opacity] of FALLOFF) fade.addColorStop(at, `rgba(0,0,0,${opacity})`);
  context.fillStyle = fade;
  context.fillRect(0, 0, 32, 32);
  context.globalCompositeOperation = "source-in";
  context.fillStyle = colour;
  context.fillRect(0, 0, 32, 32);
  return image;
}

/** `null` without a 2D context or a `ResizeObserver`. `inks`: grey, then the three colours. */
export function createField(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  light: HTMLElement,
  inks: readonly HTMLElement[],
  options: FieldOptions,
): Field | null {
  if (typeof ResizeObserver === "undefined") return null;
  const context = canvas.getContext("2d");
  if (!context) return null;

  let now = options;
  const grains: Grain[] = [];
  /** Seconds the dust has moved, and seconds gathered since the last picture. */
  let time = 0;
  let gathered = 0;

  // ---- The theme's colours

  let seen = "";
  let paints: { fill: CanvasRenderingContext2D["fillStyle"]; strength: number }[] = [];
  let halos: HTMLCanvasElement[] = [];

  /** Whether a colour or a strength has changed since the last look. Only then are halos made again. */
  const readInks = (): boolean => {
    const read = inks.map((ink) => {
      const { color, opacity } = getComputedStyle(ink);
      return { color, opacity };
    });
    const said = JSON.stringify(read);
    if (said === seen) return false;
    seen = said;
    paints = read.map(({ color, opacity }, i) => {
      // A canvas ignores a colour it doesn't know, and keeps the one before it.
      context.fillStyle = PLAIN[i] ?? PLAIN[0];
      context.fillStyle = color;
      return { fill: context.fillStyle, strength: Number(opacity) };
    });
    halos = paints.slice(1).map(({ fill }) => haloOf(canvas.ownerDocument, fill));
    return true;
  };

  // ---- The box

  let width = 0;
  let height = 0;
  /** The screen's own pixels for each CSS pixel. */
  let dots = 0;
  /** Pixels of the canvas for each CSS pixel. */
  let ratio = 1;

  /** As many specks as the box asks for. */
  const count = () => {
    const wanted = Math.round(Math.min((width * height) / 2200, 500) * now.density);
    const target = clamp(wanted, 12, 500);
    grains.length = Math.min(grains.length, target);
    for (let i = grains.length; i < target; i++) {
      const fresh = now.still || (time === 0 && i < STILL);
      grains.push({ ...speck(i), heat: 0, seen: fresh ? 1 : 0 });
    }
    // Before the light has moved, the picture is the one a fresh load would show.
    if (time > 0) return;
    for (const grain of grains) grain.heat = stillHeat(grain.u, grain.v, width, height);
  };

  /** Whether the size of the box or the sharpness of the screen has changed. */
  const fit = (): boolean => {
    const [wide, high] = [root.clientWidth, root.clientHeight];
    if (wide === width && high === height && dots === window.devicePixelRatio) return false;
    width = wide;
    height = high;
    dots = window.devicePixelRatio;
    box = null;
    // As in print. The canvas and the specks stay as they are.
    if (!width || !height) return false;
    ratio = Math.min(dots, 2, Math.sqrt(8_000_000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    count();
    return true;
  };

  // ---- The light

  let [lightU, lightV]: readonly [number, number] = START;
  /** The size of the light and of its reach: smaller while it follows a pointer. */
  let size = 1;
  /** The pointer, in pixels of the window. */
  let pointer: { x: number; y: number } | null = null;
  /** The root's rectangle in the window, until something may have moved it. */
  let box: DOMRect | null = null;

  /** Where the pointer wants the light, or `null` when it isn't over the section any more. */
  const pointed = (): readonly [number, number] | null => {
    if (!pointer) return null;
    box ??= root.getBoundingClientRect();
    const u = (pointer.x - box.left) / box.width;
    const v = (pointer.y - box.top) / box.height;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return [u, v];
    pointer = null;
    return null;
  };

  // ---- Moving and drawing

  const step = (dt: number) => {
    time += dt * now.speed;
    const goal = pointed();
    const [goalU, goalV] = goal ?? wander(time);
    const closer = eased(goal ? 9 : 2, dt);
    lightU += (goalU - lightU) * closer;
    lightV += (goalV - lightV) * closer;
    size += ((goal ? 0.6 : 1) - size) * eased(4, dt);

    const far = reach(width, height) * size;
    const warming = eased(8, dt);
    for (const grain of grains) {
      const heading = grain.angle + 0.5 * Math.sin(0.3 * time + grain.phase);
      const way = grain.pace * dt * now.speed;
      grain.u = wrapped(grain.u + (Math.cos(heading) * way) / width);
      grain.v = wrapped(grain.v + (Math.sin(heading) * way) / height);
      const distance = Math.hypot((grain.u - lightU) * width, (grain.v - lightV) * height);
      const lit = glow(distance / far);
      grain.heat =
        lit > grain.heat
          ? grain.heat + (lit - grain.heat) * warming
          : Math.max(lit, grain.heat - dt / 6);
      grain.seen = Math.min(1, grain.seen + dt / 0.8);
    }
  };

  const disc = ({ u, v }: Grain, radius: number) => {
    context.beginPath();
    context.arc(u * width, v * height, radius, 0, 2 * Math.PI);
  };

  const draw = () => {
    if (!width || !height) return;
    const x = ((lightU - START[0]) * width).toFixed(2);
    const y = ((lightV - START[1]) * height).toFixed(2);
    light.style.transform = `translate3d(${x}px,${y}px,0) scale(${size.toFixed(4)})`;

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const shades = grains.map(({ heat }) => shade(heat));

    // Grey first, then the halos, so that what glows lies on top.
    const [grey, ...lights] = paints;
    context.fillStyle = grey?.fill ?? PLAIN[0];
    grains.forEach((grain, i) => {
      const weight = shades[i]?.[3] ?? 0;
      if (weight < FAINT) return;
      context.globalAlpha = weight * (grey?.strength ?? 0) * grain.seen;
      disc(grain, grain.r);
      context.fill();
    });
    grains.forEach(({ u, v, r, seen }, i) => {
      const wide = r * 5;
      halos.forEach((halo, light) => {
        const weight = shades[i]?.[light] ?? 0;
        if (weight < FAINT) return;
        context.globalAlpha = weight * (lights[light]?.strength ?? 0) * seen * HALO;
        context.drawImage(halo, u * width - wide, v * height - wide, 2 * wide, 2 * wide);
      });
    });
    grains.forEach((grain, i) => {
      let alone = false;
      lights.forEach(({ fill, strength }, light) => {
        const weight = shades[i]?.[light] ?? 0;
        if (weight < FAINT) return;
        disc(grain, grain.r * 1.2);
        if (!alone) {
          // It hides what lies under it. Two specks that meet would otherwise add up, and then the
          // words over them can fall below 4.5:1.
          alone = true;
          context.globalCompositeOperation = "destination-out";
          context.globalAlpha = (1 - (shades[i]?.[3] ?? 0)) * grain.seen;
          context.fill();
          context.globalCompositeOperation = "source-over";
        }
        context.globalAlpha = weight * strength * grain.seen;
        context.fillStyle = fill;
        context.fill();
      });
    });
  };

  const look = () => {
    if (readInks()) draw();
  };
  const refit = () => {
    if (fit()) draw();
  };

  // ---- What it listens to

  const sizes = new ResizeObserver(refit);

  // A theme nearly always switches with an attribute on an ancestor: look on the next frame, and
  // then at most four times a second, because some ancestors have their style written every frame.
  let lastLook = Number.NEGATIVE_INFINITY;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const lookNow = () => {
    frame = 0;
    timer = undefined;
    lastLook = performance.now();
    look();
  };
  const lookSoon = () => {
    if (frame || timer !== undefined) return;
    const wait = lastLook + LOOKS - performance.now();
    if (wait > 0) timer = setTimeout(lookNow, wait);
    else frame = requestAnimationFrame(lookNow);
  };
  const themes = new MutationObserver(lookSoon);

  // No event says that a scroll has moved the section under a still pointer.
  const forgetBox = () => {
    box = null;
  };
  const letGo = () => {
    pointer = null;
    box = null;
  };
  const onMove = (event: PointerEvent) => {
    if (!now.interactive || event.pointerType === "touch") return;
    pointer = { x: event.clientX, y: event.clientY };
  };

  readInks();
  refit();
  sizes.observe(root);
  for (let one: Element | null = root; one; one = one.parentElement) {
    themes.observe(one, { attributes: true });
  }
  // The root lets the pointer through, so its parent hears it, over buttons and text too.
  const section = root.parentElement;
  section?.addEventListener("pointermove", onMove, { passive: true });
  section?.addEventListener("pointerleave", letGo, { passive: true });
  window.addEventListener("resize", refit);
  window.addEventListener("scroll", forgetBox, { capture: true, passive: true });

  return {
    look,
    advance(delta) {
      if (!width || !height) return;
      gathered += delta;
      if (gathered < PICTURE) return;
      // Another screen, or a zoom that left the box as it was.
      if (window.devicePixelRatio !== dots) fit();
      step(gathered);
      gathered = 0;
      draw();
    },
    set(next) {
      const recount = next.density !== now.density;
      now = next;
      if (!now.interactive) letGo();
      if (now.still) for (const grain of grains) grain.seen = 1;
      if (!width || !height) return;
      if (recount) count();
      draw();
    },
    destroy() {
      sizes.disconnect();
      themes.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      section?.removeEventListener("pointermove", onMove);
      section?.removeEventListener("pointerleave", letGo);
      window.removeEventListener("resize", refit);
      window.removeEventListener("scroll", forgetBox, { capture: true });
    },
  };
}
