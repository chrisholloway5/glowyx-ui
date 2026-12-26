/** What a computed style paints, as Figma's fills, lines and shadows, each with the variable behind it. */
import type {
  GradientPaint,
  KitEffectStyle,
  KitPaint,
  KitShadow,
  KitStroke,
  KitVariable,
  Rgba,
  SolidPaint,
} from "../../apps/figma/src/kit.ts";
import { listed, rgbaOf, sameColour, shadowsOf } from "./colours.ts";
import type { Dyes, FoundColour } from "./dyes.ts";
import type { Reading } from "./open.ts";
import { get, type Prop, px } from "./page/props.ts";
import type { RawGradient, Rect } from "./page/read.ts";

const hex = ([r, g, b, a]: Rgba) =>
  [r, g, b, ...(a < 0.998 ? [a] : [])]
    .map((part) =>
      Math.round(part * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

const NOTHING: Rgba = [0, 0, 0, 0];
const round4 = (x: number) => Math.round(x * 1e4) / 1e4;

/** A dyed value by day and by night. */
export type Pair = readonly [day: string, night: string];

const isSameShadow = (one: KitShadow, other: KitShadow) =>
  one.inner === other.inner &&
  (["x", "y", "blur", "spread"] as const).every(
    (part) => Math.abs(one[part] - other[part]) < 0.02,
  ) &&
  sameColour(one.color, other.color);

/** What the variables are, and the colours that had to be made because the library has no name for them. */
export class Palette {
  /** By name, what a colour is by day and by night. */
  readonly #known = new Map<string, readonly [light: Rgba, dark: Rgba]>();
  readonly #numbers = new Map<string, number>();
  readonly #shadows = new Map<string, readonly KitShadow[]>();
  readonly #dyes: Dyes;
  readonly made = new Map<string, KitVariable>();

  constructor(
    variables: readonly KitVariable[],
    shadows: readonly Pick<KitEffectStyle, "name" | "shadows">[],
    dyes: Dyes,
  ) {
    for (const { name, light, dark } of variables) {
      if (typeof light === "object") this.#known.set(name, [light, dark as Rgba]);
      if (typeof light === "number") this.#numbers.set(name, light);
    }
    for (const one of shadows) this.#shadows.set(one.name, one.shadows);
    this.#dyes = dyes;
  }

  /**
   * A colour from what it is by day and by night, and from both dyed in every coat. Nothing for one that
   * can't be seen. A variable only counts when its own value is the one that is there.
   */
  paint(light: string, dark: string, coats: readonly Pair[]): SolidPaint | undefined {
    const [day, night] = [rgbaOf(light), rgbaOf(dark)];
    if (day[3] < 0.002 && night[3] < 0.002) return undefined;
    const found = coats.flatMap(([byDay, byNight]) => {
      const one = this.#dyes.colour(byDay);
      const own = one && this.#known.get(one.name);
      return one && own && one.name === this.#dyes.colour(byNight)?.name ? [{ ...one, own }] : [];
    });
    const whole = found.find(
      ({ alpha, own }) => alpha > 0.998 && sameColour(own[0], day) && sameColour(own[1], night),
    );
    if (whole) return { kind: "solid", color: day, variable: whole.name };
    if (sameColour(day, night)) return { kind: "solid", color: day };
    const part = found.find((one) => this.#isPartOf(one, day, night));
    return { kind: "solid", color: day, variable: this.#make(day, night, part) };
  }

  /** The variable behind a number, from the number in both runs of every coat. */
  number(
    value: number,
    coats: readonly (readonly [number, number])[],
    find: "size" | "line" | "weight",
  ): string | undefined {
    for (const [a, b] of coats) {
      const name =
        find === "weight" ? this.#dyes.weight(a, b) : this.#dyes.size(a, b, find === "line");
      const own = name === undefined ? undefined : this.#numbers.get(name);
      // The browser cuts a line to whole pixels, and a radius of thousands stands for a round end.
      if (own !== undefined && Math.abs((find === "line" ? Math.floor(own) : own) - value) < 0.02)
        return name;
    }
    return undefined;
  }

  /** The variable that is all of these shadows. */
  shadow(shadows: readonly KitShadow[], coats: readonly (readonly [string[], string[]])[]) {
    for (const [day, night] of coats) {
      const [name, byNight] = [day, night].map((list) =>
        list
          .map((css) => this.#dyes.colour(css)?.name)
          .find((one) => one && this.#shadows.has(one)),
      );
      const own = name === byNight && name ? this.#shadows.get(name) : undefined;
      if (
        own?.length === shadows.length &&
        own.every((one, at) => isSameShadow(one, shadows[at] as KitShadow))
      )
        return name;
    }
    return undefined;
  }

  /** The same paint with less of it. */
  thin(paint: SolidPaint, opacity: number): SolidPaint {
    if (opacity > 0.998) return paint;
    const less = ([r, g, b, a]: Rgba): Rgba => [r, g, b, round4(a * opacity)];
    const { variable, color } = paint;
    const own = variable
      ? (this.#known.get(variable) ?? this.#both(this.made.get(variable)))
      : undefined;
    if (!variable || !own) return { kind: "solid", color: less(color) };
    const [day, night] = [less(own[0]), less(own[1])];
    return {
      kind: "solid",
      color: day,
      variable: this.#make(day, night, { name: variable.replace(/^mixed-/, ""), alpha: opacity }),
    };
  }

  #both(made: KitVariable | undefined): readonly [Rgba, Rgba] | undefined {
    return made && [made.light as Rgba, made.dark as Rgba];
  }

  /** Whether a colour is so many percent of a variable. */
  #isPartOf({ name, alpha }: FoundColour, day: Rgba, night: Rgba): boolean {
    const own = this.#known.get(name);
    const less = ([r, g, b, a]: Rgba): Rgba => [r, g, b, (a * Math.round(alpha * 100)) / 100];
    return (
      own !== undefined &&
      sameColour(less(own[0]), day, 0.004) &&
      sameColour(less(own[1]), night, 0.004)
    );
  }

  /** A colour that has no name: a mix of others. It needs one, or it would stay light in the dark. */
  #make(day: Rgba, night: Rgba, thinned?: FoundColour): string {
    // The name says all of what it is, for each component is read by itself and all come together in one file.
    const percent = Math.round((thinned?.alpha ?? 0) * 100);
    const plain = thinned && this.#isPartOf(thinned, day, night);
    const name =
      plain && thinned ? `mixed-${thinned.name}-${percent}` : `mixed-${hex(day)}-${hex(night)}`;
    if (!this.made.has(name)) {
      const what = plain
        ? `${percent}% of --${thinned?.name}.`
        : `A mix of others: #${hex(day)} by day, #${hex(night)} by night.`;
      // Figma takes a part of a colour, but only of one that isn't see-through already.
      const whole = plain && thinned ? this.#known.get(thinned.name) : undefined;
      const isSolid = whole?.every(([, , , alpha]) => alpha > 0.998);
      this.made.set(name, {
        name,
        path: `mixed/${name.slice("mixed-".length)}`,
        collection: "Colours",
        type: "COLOR",
        light: day,
        dark: night,
        description: `${what} The library works it out where it is used and has no variable for it.`,
        scopes: ["ALL_SCOPES"],
        made: true,
        ...(thinned && isSolid && { thin: { of: thinned.name, percent } }),
      });
    }
    return name;
  }
}

/** The styles of one element in every light. */
export class Look {
  readonly #reading: Reading;
  readonly #palette: Palette;
  readonly key: string;
  readonly scale: number;

  constructor(reading: Reading, palette: Palette, key: string) {
    this.#reading = reading;
    this.#palette = palette;
    this.key = key;
    this.scale = reading.scales[key.replace(/::.*$/, "")] ?? 1;
  }

  get light() {
    return this.#reading.light[this.key];
  }
  of(name: Prop): string {
    return get(this.light, name);
  }
  dark(name: Prop): string {
    return get(this.#reading.dark[this.key], name);
  }
  /** A length in pixels as it is shown, which is another than the sheet's in a box that is made smaller. */
  px(name: Prop): number {
    return px(this.light, name) * this.scale;
  }
  /** The same for one that may be no length but a word such as "normal". */
  maybe(name: Prop): number | undefined {
    const value = Number.parseFloat(this.of(name));
    return Number.isNaN(value) ? undefined : value * this.scale;
  }

  #runs(name: Prop) {
    return this.#reading.coats.map(
      ({ sizes: [a, b] }) => [px(a[this.key], name), px(b[this.key], name)] as const,
    );
  }
  /** The variable behind a length, if there is one. `whole` for lines, which the browser cuts to whole pixels. */
  length(name: Prop, whole = false): string | undefined {
    if (this.scale !== 1) return undefined;
    return this.#palette.number(this.px(name), this.#runs(name), whole ? "line" : "size");
  }
  weight(): string | undefined {
    return this.#palette.number(px(this.light, "font-weight"), this.#runs("font-weight"), "weight");
  }

  #dyed(name: Prop): Pair[] {
    return this.#reading.coats.map(
      ({ colours: { light, dark } }) =>
        [get(light[this.key], name), get(dark[this.key], name)] as const,
    );
  }

  colour(name: Prop): SolidPaint | undefined {
    const [light, dark] = [this.of(name), this.dark(name)];
    if (!light || light === "none" || light.startsWith("url") || light.startsWith("context"))
      return undefined;
    return this.#palette.paint(light, dark || light, this.#dyed(name));
  }

  thin(paint: SolidPaint, opacity: number): SolidPaint {
    return this.#palette.thin(paint, opacity);
  }

  /** The fills of a box, the lowest first. `odd` hears of what Figma can't fill with. */
  fills(box: Rect, odd: (what: string) => void): KitPaint[] {
    const fills: KitPaint[] = [];
    const below = this.colour("background-color");
    if (below) fills.push(below);
    const image = this.of("background-image");
    if (image === "none" || image === "") return fills;
    const [layers, dark] = [listed(image), listed(this.dark("background-image"))];
    const coats = this.#dyed("background-image").map((pair) => pair.map(listed));
    if (this.of("background-size") !== "auto") odd("a background with a size of its own");
    for (let at = layers.length - 1; at >= 0; at--) {
      const dyed = coats.map(([day, night]) => [day?.[at] ?? "", night?.[at] ?? ""] as const);
      const paint = this.#gradient([layers[at] ?? "", dark[at] ?? layers[at] ?? ""], dyed, box);
      if (paint) fills.push(paint);
      else if (paint === undefined) odd("a background that is no plain gradient");
    }
    return fills;
  }

  /** A gradient as a computed style writes it. Null when it shows nothing, undefined when it is another kind. */
  #gradient(
    both: Pair,
    coats: readonly Pair[],
    [, , width, height]: Rect,
  ): GradientPaint | null | undefined {
    const inside = (text: string) => listed(/^linear-gradient\((.*)\)$/s.exec(text)?.[1] ?? "");
    const [light, dark] = [inside(both[0]), inside(both[1])];
    const dyed = coats.map(([day, night]) => [inside(day), inside(night)] as const);
    if (light.length < 2) return undefined;
    const way = light[0] ?? "";
    const hasWay = /^(?:to\s|-?[\d.]+(?:deg|rad|turn)\b)/.test(way);
    const angle = hasWay ? angleOf(way, width, height) : 180;
    if (angle === undefined) return undefined;
    const from = hasWay ? 1 : 0;
    const turn = (angle * Math.PI) / 180;
    const long = Math.abs(width * Math.sin(turn)) + Math.abs(height * Math.cos(turn));
    const stops = light.slice(from).map((text, index) => {
      const [colour, place] = stopOf(text);
      const at = place === "" ? index / Math.max(1, light.length - from - 1) : along(place, long);
      if (at === undefined || at < 0 || at > 1.0001) return undefined;
      const same = (list: readonly string[]) => stopOf(list[from + index] ?? text)[0];
      const pairs = dyed.map(([day, night]) => [same(day), same(night)] as const);
      const paint = this.#palette.paint(colour, same(dark), pairs);
      return {
        at: round4(Math.min(1, at)),
        color: paint?.color ?? rgbaOf(colour),
        ...(paint?.variable && { variable: paint.variable }),
      };
    });
    if (stops.includes(undefined)) return undefined;
    const real = stops.filter((each) => each !== undefined);
    if (real.every(({ color }) => color[3] < 0.002)) return null;
    return { kind: "linear", transform: alongAngle(angle, width, height), stops: real };
  }

  /** The line around a box, inside its edge as in CSS. One that can't be seen still takes room. */
  border([, , width, height]: Rect, odd: (what: string) => void): KitStroke | undefined {
    const sides = (["top", "right", "bottom", "left"] as const).map((side) => ({
      width: this.of(`border-${side}-style`) === "none" ? 0 : this.px(`border-${side}-width`),
      style: this.of(`border-${side}-style`),
      paint: this.colour(`border-${side}-color`),
    }));
    const wide = sides.filter(({ width }) => width > 0);
    const [some] = wide;
    if (!some) return undefined;
    const weights = sides.map(({ width }) => width) as [number, number, number, number];
    const [weight] = weights;
    const line = {
      weight: weights.every((each) => each === weight) ? weight : weights,
      align: "INSIDE" as const,
      ...(some.style === "dashed" && { dash: [some.width * 3, some.width * 2] }),
      ...(some.style === "dotted" && { dash: [0.01, some.width * 2], cap: "ROUND" as const }),
    };
    const drawn = wide.filter(({ paint }) => paint);
    const paint = drawn[0]?.paint;
    if (!paint) return { ...line, paint: { kind: "solid", color: [0, 0, 0, 0] } };
    const same = (one?: SolidPaint, other?: SolidPaint) =>
      one?.variable === other?.variable &&
      sameColour(one?.color ?? NOTHING, other?.color ?? NOTHING);
    if (wide.every((side) => same(side.paint, paint))) return { ...line, paint };

    // Figma has one paint for all sides. Where a single side has another colour, a gradient that changes
    // at once does the same: in CSS the colours meet halfway round the corner.
    const [top, right, bottom, left] = sides.map((side) => side.paint);
    const change = (degrees: 90 | 180, at: number, before: SolidPaint, after: SolidPaint) => {
      const stop = ({ color, variable }: SolidPaint, at: number) => ({
        ...{ at, color },
        ...(variable && { variable }),
      });
      const stops = [stop(before, 0), stop(before, at), stop(after, at), stop(after, 1)];
      const [across, down] = degrees === 90 ? [width, 1] : [1, height];
      const transform = alongAngle(degrees, across, down);
      return { ...line, paint: { kind: "linear" as const, transform, stops } };
    };
    /** The share of the box that a side with half its corners takes. */
    const share = (
      side: number,
      corner: "top-left" | "top-right" | "bottom-left",
      long: number,
    ) => {
      const round = Math.min(this.px(`border-${corner}-radius`), long / 2);
      return Math.max(weights[side] ?? 0, round * (1 - Math.SQRT1_2)) / long;
    };
    if (wide.length === 4 && top && right && bottom && left) {
      if (same(left, right)) {
        if (same(top, left)) return change(180, 1 - share(2, "bottom-left", height), top, bottom);
        if (same(bottom, left)) return change(180, share(0, "top-left", height), top, bottom);
      }
      if (same(top, bottom)) {
        if (same(left, top)) return change(90, 1 - share(1, "top-right", width), left, right);
        if (same(right, top)) return change(90, share(3, "top-left", width), left, right);
      }
    }
    // Sides without a colour, such as the three of a tab that has a line below it.
    if (drawn.every((side) => same(side.paint, paint))) {
      const [a, b, c, d] = sides.map(({ width, paint: own }) => (own ? width : 0));
      return { ...line, weight: [a ?? 0, b ?? 0, c ?? 0, d ?? 0], paint };
    }
    odd("a border in several colours");
    return { ...line, paint };
  }

  /** The shadows, the topmost first as in CSS, with the rings among them apart. */
  shadows(): { soft: KitShadow[]; rings: KitShadow[]; style?: string } {
    const [light, dark] = [shadowsOf(this.of("box-shadow")), shadowsOf(this.dark("box-shadow"))];
    const coats = this.#dyed("box-shadow").map(
      ([day, night]) => [shadowsOf(day), shadowsOf(night)] as const,
    );
    const shown = light.flatMap((shadow, at): KitShadow[] => {
      const other = dark[at] ?? shadow;
      // Dyed, a shadow variable is one shadow, and the others move up. Only an equal number can be compared.
      const dyed = coats.flatMap(([day, night]) =>
        day.length === light.length && night.length === dark.length
          ? [[day[at]?.colour ?? "#0000", night[at]?.colour ?? "#0000"] as const]
          : [],
      );
      const paint = this.#palette.paint(shadow.colour, other.colour, dyed);
      if (!paint) return [];
      const { inner } = shadow;
      const [x, y, blur, spread] = [shadow.x, shadow.y, shadow.blur, shadow.spread].map(
        (length) => length * this.scale,
      ) as [number, number, number, number];
      if (x === 0 && y === 0 && blur === 0 && spread === 0) return [];
      return [
        {
          ...{ inner, x, y, blur, spread, color: paint.color },
          ...(paint.variable && { variable: paint.variable }),
        },
      ];
    });
    const isRing = ({ x, y, blur, spread }: KitShadow) => !x && !y && !blur && spread > 0;
    const soft = shown.filter((shadow) => !isRing(shadow));
    const colours = coats.map(
      ([day, night]) =>
        [day.map(({ colour }) => colour), night.map(({ colour }) => colour)] as const,
    );
    // A style is the whole of the shadow. With a ring in it the ring would be there twice.
    const whole = soft.length > 0 && soft.length === shown.length;
    const style = whole ? this.#palette.shadow(soft, colours as [string[], string[]][]) : undefined;
    return {
      soft,
      rings: shown.filter(isRing),
      ...(style && { style }),
    };
  }
}

/** A stop of a gradient as its colour and its place: "rgb(0, 0, 0)" and "50%". */
function stopOf(text: string): [colour: string, place: string] {
  let depth = 0;
  for (const [at, letter] of [...text.trim()].entries()) {
    if (letter === "(") depth++;
    if (letter === ")") depth--;
    if (letter === " " && depth === 0)
      return [
        text.trim().slice(0, at),
        text
          .trim()
          .slice(at + 1)
          .trim(),
      ];
  }
  return [text.trim(), ""];
}

/** A place on a line of so many pixels, as a share of it: "50%", "12px" or "calc(50% + 12px)". */
function along(place: string, long: number): number | undefined {
  const parts = /^(?:calc\()?(-?[\d.]+%)?(?:\s*([+-])\s*)?(-?[\d.]+px)?\)?$/.exec(place);
  if (!parts || !(parts[1] || parts[3])) return undefined;
  const [, share = "0", sign, length = "0"] = parts;
  const pixels = Number.parseFloat(length) * (sign === "-" ? -1 : 1);
  return Number.parseFloat(share) / 100 + pixels / (long || 1);
}

function angleOf(way: string, width: number, height: number): number | undefined {
  const [, number, unit] = /^(-?[\d.]+)(deg|rad|turn)$/.exec(way) ?? [];
  if (number) return Number(number) * (unit === "rad" ? 180 / Math.PI : unit === "turn" ? 360 : 1);
  const plain = { "to top": 0, "to right": 90, "to bottom": 180, "to left": 270 }[way];
  if (plain !== undefined) return plain;
  // To a corner: across the diagonal that joins the other two.
  const [, down, side] = /^to (top|bottom) (left|right)$/.exec(way) ?? [];
  if (!down) return undefined;
  const slope = (Math.atan2(height, width) * 180) / Math.PI;
  if (down === "top") return side === "right" ? slope : 360 - slope;
  return side === "right" ? 180 - slope : 180 + slope;
}

/** Figma's matrix for a line from one point of a box to another: it takes the box's unit square to one where the gradient runs from left to right. */
export function alongLine(
  [x1, y1]: readonly [number, number],
  [x2, y2]: readonly [number, number],
  width: number,
  height: number,
): GradientPaint["transform"] {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const long = dx * dx + dy * dy || 1;
  const five = (x: number) => Math.round(x * 1e5) / 1e5 + 0;
  // t = ((p - from) · d) / |d|², and across it the same at a right angle.
  const row = (ax: number, ay: number, off: number) =>
    [
      five((ax * width) / long),
      five((ay * height) / long),
      five(-(x1 * ax + y1 * ay) / long + off),
    ] as const;
  return [row(dx, dy, 0), row(-dy, dx, 0.5)];
}

/** The same for an angle of CSS, where the line is long enough to reach the corners. */
export function alongAngle(degrees: number, width: number, height: number) {
  const turn = (degrees * Math.PI) / 180;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const half = (Math.abs(width * sin) + Math.abs(height * cos)) / 2;
  const [cx, cy] = [width / 2, height / 2];
  return alongLine(
    [cx - sin * half, cy + cos * half],
    [cx + sin * half, cy - cos * half],
    width,
    height,
  );
}

/** A gradient of an SVG for a shape in a box, whose left upper corner is at `x`, `y` in the gradient's own units. */
export function svgGradient(
  { kind, units, at, matrix, stops }: RawGradient,
  look: (key: string) => Look,
  [x, y, width, height]: Rect,
): GradientPaint | undefined {
  if (kind !== "linear") return undefined;
  const [a, b, c, d, e, f] = matrix;
  const point = (px = 0, py = 0): [number, number] => {
    const [tx, ty] = [a * px + c * py + e, b * px + d * py + f];
    return units === "userSpaceOnUse" ? [tx - x, ty - y] : [tx * width, ty * height];
  };
  return {
    kind: "linear",
    transform: alongLine(point(at[0], at[1]), point(at[2], at[3]), width, height),
    stops: stops.map(({ at, key }) => {
      const style = look(key);
      const paint = style.colour("stop-color");
      const thinned = paint && style.thin(paint, Number(style.of("stop-opacity") || 1));
      return {
        at,
        color: thinned?.color ?? ([0, 0, 0, 0] as const),
        ...(thinned?.variable && { variable: thinned.variable }),
      };
    }),
  };
}
