/** What a computed style paints, as Figma's fills, lines and shadows, each with the variable behind it. */
import type {
  GradientPaint,
  KitEffectStyle,
  KitFrame,
  KitPaint,
  KitShadow,
  KitStroke,
  KitVariable,
  Rgba,
  SolidPaint,
} from "../../apps/figma/src/kit.ts";
import { type Patch, patchesOf } from "./backgrounds.ts";
import { type CssShadow, rgbaOf, sameColour, shadowsOf } from "./colours.ts";
import type { Dyes, FoundColour } from "./dyes.ts";
import { filterOf, type Tint, tinted } from "./filters.ts";
import { alongAngle, coloursOf, isColour, type ShapePlace, svgWay } from "./gradients.ts";
import { listed } from "./lengths.ts";
import type { Reading } from "./open.ts";
import { type Ovals, ovalPath } from "./outlines.ts";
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

/** What filters make of the colours of an element, by day and by night. */
export type Tints = readonly [day: Tint, night: Tint];
const CLEAR = "rgba(0, 0, 0, 0)";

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

  /** The same paint behind filters. One that they leave as it is keeps its variable. */
  tint(paint: SolidPaint, [day, night]: Tints): SolidPaint {
    if (day.length + night.length === 0) return paint;
    const { variable, color } = paint;
    const own = variable
      ? (this.#known.get(variable) ?? this.#both(this.made.get(variable)))
      : undefined;
    const [light, dark] = own ?? [color, color];
    const [byDay, byNight] = [tinted(light, day), tinted(dark, night)];
    if (sameColour(light, byDay) && sameColour(dark, byNight)) return paint;
    if (sameColour(byDay, byNight)) return { kind: "solid", color: byDay };
    return { kind: "solid", color: byDay, variable: this.#make(byDay, byNight) };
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
        // Nobody picks one by hand, and there are more of them than of those with a name.
        scopes: [],
        made: true,
        ...(thinned && isSolid && { thin: { of: thinned.name, percent } }),
      });
    }
    return name;
  }
}

/** What a box is filled with, and what of its background lies on that. */
export interface Ground {
  fills: KitPaint[];
  patches: Patch[];
  /** What shows only under a border that is see-through itself: a line of many colours. */
  line?: KitPaint;
}

/** The sides of a box in the order that the sheet and Figma give them in. */
export const SIDES = ["top", "right", "bottom", "left"] as const;

/** The styles of one element in every light. */
export class Look {
  readonly #reading: Reading;
  readonly #palette: Palette;
  readonly key: string;
  readonly scale: number;
  /** What the filters of the element and of all around it do to its colours. */
  readonly tints: Tints;

  constructor(reading: Reading, palette: Palette, key: string, tints: Tints = [[], []]) {
    this.#reading = reading;
    this.#palette = palette;
    this.key = key;
    this.tints = tints;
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
  /** What the element shows of itself. Where that is another share by night, its colours have it in them. */
  opacity(): number {
    const [day = 1, night = 1] = [this.of("opacity"), this.dark("opacity")].map((css) =>
      Number(css || 1),
    );
    return Math.abs(day - night) > 0.01 ? 1 : day;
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

  /** How wide the line around its box is on each side. */
  borders(): [number, number, number, number] {
    return SIDES.map((side) =>
      this.of(`border-${side}-style`) === "none" ? 0 : this.px(`border-${side}-width`),
    ) as [number, number, number, number];
  }

  /** How round the corners of its box are: top left, top right, bottom right, bottom left. */
  corners([, , width, height]: Rect): [number, number, number, number] {
    return (["top-left", "top-right", "bottom-right", "bottom-left"] as const).map((corner) => {
      // Figma has no corner that is wider than high, so a share is one of the shorter side.
      const [share, down = share] = this.of(`border-${corner}-radius`)
        .split(" ")
        .map((one) => (one.endsWith("%") ? Number.parseFloat(one) / 100 : undefined));
      if (share === undefined || down === undefined) return this.px(`border-${corner}-radius`);
      // Half a circle: a half of its width, and all of its height.
      const isRound = share !== down && Math.abs(share * width - down * height) < 0.6;
      return isRound ? share * width : share * Math.min(width, height);
    }) as [number, number, number, number];
  }

  /** The corners again, each as wide and as high as it is, where one of them isn't as wide as high. */
  ovals([, , width, height]: Rect): Ovals | undefined {
    const all = (["top-left", "top-right", "bottom-right", "bottom-left"] as const).map(
      (corner) => {
        const [across = "0px", down = across] = this.of(`border-${corner}-radius`).split(" ");
        const long = (said: string, side: number) =>
          (said.endsWith("%") ? (Number.parseFloat(said) / 100) * side : Number.parseFloat(said)) ||
          0;
        return [long(across, width), long(down, height)] as const;
      },
    ) as unknown as Ovals;
    if (all.every(([across, down]) => Math.abs(across - down) < 0.6)) return undefined;
    // Corners that are too large for their box shrink together.
    const [tl, tr, br, bl] = all;
    const less = Math.min(
      1,
      ...(
        [
          [width, tl[0] + tr[0]],
          [height, tr[1] + br[1]],
          [width, br[0] + bl[0]],
          [height, bl[1] + tl[1]],
        ] as const
      ).map(([side, sum]) => (sum > 0 ? side / sum : 1)),
    );
    return all.map(([across, down]) => [across * less, down * less]) as unknown as Ovals;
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
    return this.#paint(light, dark || light, this.#dyed(name));
  }

  #paint(light: string, dark: string, coats: readonly Pair[]): SolidPaint | undefined {
    const paint = this.#palette.paint(light, dark, coats);
    return paint && this.#palette.tint(paint, this.tints);
  }

  thin(paint: SolidPaint, opacity: number): SolidPaint {
    return this.#palette.thin(paint, opacity);
  }

  /** The room inside a box's border, from the corner of the box. A background's pictures are laid out in it. */
  #inside([, , width, height]: Rect): Rect {
    const [top, right, bottom, left] = this.borders();
    return [left, top, width - left - right, height - top - bottom];
  }

  /** The part of a box that its colour keeps to, where it leaves an edge free that shows what is behind. */
  #clear(box: Rect): Omit<Patch, "fill"> | undefined {
    // The colour goes by the last of the pictures.
    const clip = listed(this.of("background-clip")).at(-1);
    const borders = this.borders();
    const isSeen = SIDES.some((side, at) => borders[at] && this.colour(`border-${side}-color`));
    if (clip === "padding-box") return isSeen || borders.every((each) => !each) ? undefined : {};
    if (clip !== "content-box") return undefined;
    const [top, right, bottom, left] = SIDES.map(
      (side, at) => (borders[at] ?? 0) + this.px(`padding-${side}`),
    ) as [number, number, number, number];
    if (top + right + bottom + left < 0.1) return undefined;
    const part: Rect = [left, top, box[2] - left - right, box[3] - top - bottom];
    if (part[2] < 0.05 || part[3] < 0.05) return undefined;
    const most = Math.min(box[2], box[3]) / 2;
    const [tl, tr, br, bl] = this.corners(box).map((corner) => Math.min(corner, most)) as [
      ...[number, number, number, number],
    ];
    const less = (corner: number, across: number, down: number) =>
      [Math.max(0, corner - across), Math.max(0, corner - down)] as const;
    const corners: Ovals = [
      less(tl, left, top),
      less(tr, right, top),
      less(br, right, bottom),
      less(bl, left, bottom),
    ];
    return { part, data: ovalPath([0, 0, part[2], part[3]], corners) };
  }

  /** What fills a box, the lowest first, and what of it needs layers. `odd` hears of what Figma can't show. */
  ground(box: Rect, odd: (what: string) => void): Ground {
    return this.of("background-clip") === "text"
      ? { fills: [], patches: [] }
      : this.#background(box, odd);
  }

  /** What the letters in a box are filled with, where its background shows only through them. */
  letters(box: Rect, odd: (what: string) => void): KitPaint | undefined {
    if (this.of("background-clip") !== "text") return undefined;
    const { fills, patches } = this.#background(box, () => {});
    const [paint, ...others] = fills;
    const isOne = others.length + patches.length === 0;
    if (!isOne) odd("letters with a background");
    return isOne ? paint : undefined;
  }

  #background(box: Rect, odd: (what: string) => void): Ground {
    const ground: Ground = { fills: [], patches: [] };
    const lay = (patch: Patch) => {
      if (patch.fill && !patch.part && ground.patches.length === 0) ground.fills.push(patch.fill);
      else ground.patches.push(patch);
    };
    const below = this.colour("background-color");
    const clear = below && this.#clear(box);
    if (clear) ground.patches.push({ ...clear, fill: below });
    else if (below) lay({ fill: below });
    const image = this.of("background-image");
    if (image === "none" || image === "") return ground;
    const [layers, dark] = [listed(image), listed(this.dark("background-image"))];
    const coats = this.#dyed("background-image").map((pair) => pair.map(listed));
    const [sizes, places, repeats] = (
      ["background-size", "background-position", "background-repeat"] as const
    ).map((name) => listed(this.of(name))) as [string[], string[], string[]];
    const [origins, clips] = (["background-origin", "background-clip"] as const).map((name) =>
      listed(this.of(name)),
    ) as [string[], string[]];
    const size = [box[2], box[3]] as const;
    const whole: Rect = [0, 0, ...size];
    const inside = this.#inside(box);
    let under: Patch | undefined;
    for (let at = layers.length - 1; at >= 0; at--) {
      const layer = layers[at] ?? "";
      if (layer === "none") continue;
      // A list that is too short begins again.
      const own = (list: readonly string[]) => list[at % (list.length || 1)] ?? "";
      const laid = { size: own(sizes), place: own(places), repeat: own(repeats) };
      const dyed = coats.map(([day, night]) => [day?.[at] ?? "", night?.[at] ?? ""] as const);
      const colours = this.#colours([layer, dark[at] ?? layer], dyed);
      const room = { inside: own(origins) === "border-box" ? whole : inside, size };
      const patches = patchesOf(layer, laid, room, colours, (paint) => this.thin(paint, 0));
      if (!patches) {
        odd("a background that is no plain gradient");
        continue;
      }
      const [one, ...more] = patches;
      const isWhole = one !== undefined && more.length === 0 && !one.part && one.fill !== undefined;
      if (under) {
        const { fill } = one ?? {};
        const covers = isWhole && fill?.kind === "solid" && fill.color[3] > 0.99;
        if (covers && under.fill) ground.line = under.fill;
        else lay(under);
        under = undefined;
      }
      const next = clips[(at - 1) % (clips.length || 1)];
      const isUnder =
        at > 0 && own(clips) === "border-box" && next === "padding-box" && this.#isOpen();
      if (isWhole && isUnder) under = one;
      else patches.forEach(lay);
    }
    return ground;
  }

  /** Whether it has a border of one width that can't be seen, so that its background shows there. */
  #isOpen(): boolean {
    const weights = new Set(this.borders());
    return (
      weights.size === 1 &&
      !weights.has(0) &&
      SIDES.every((side) => this.colour(`border-${side}-color`) === undefined)
    );
  }

  /** The fills of a box that needs no layers for them. */
  fills(box: Rect, odd: (what: string) => void): KitPaint[] {
    const { fills, patches } = this.ground(box, odd);
    if (patches.length > 0) odd("a background that is no plain gradient");
    return fills;
  }

  /** What each colour of a gradient is. Nothing for one that can't be seen. */
  #colours(both: Pair, coats: readonly Pair[]): (SolidPaint | undefined)[] {
    const [light, dark] = [coloursOf(both[0]), coloursOf(both[1])];
    const dyed = coats.map(([day, night]) => [coloursOf(day), coloursOf(night)] as const);
    return light.map((colour, index) => {
      const same = (list: readonly string[]) => list[index] ?? colour;
      const pairs = dyed.map(([day, night]) => [same(day), same(night)] as const);
      return isColour(colour) ? this.#paint(colour, same(dark), pairs) : undefined;
    });
  }

  /** The line around a box, inside its edge as in CSS. One that can't be seen still takes room. */
  border([, , width, height]: Rect, odd: (what: string) => void): KitStroke | undefined {
    const edge = this.borders();
    const sides = SIDES.map((side, at) => ({
      width: edge[at] ?? 0,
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

  #shadow(css: CssShadow, colours: Pair, dyed: readonly Pair[]): KitShadow | undefined {
    const paint = this.#paint(colours[0], colours[1], dyed);
    if (!paint) return undefined;
    const [x, y, blur, spread] = [css.x, css.y, css.blur, css.spread].map(
      (length) => length * this.scale,
    ) as [number, number, number, number];
    return {
      ...{ inner: css.inner, x, y, blur, spread, color: paint.color },
      ...(paint.variable && { variable: paint.variable }),
    };
  }

  /**
   * The shadows and the blur that a filter gives all there is to see of the element. A shadow that is only
   * there by night is one that can't be seen by day. `odd` hears of what Figma can't show.
   */
  filtered(odd: (what: string) => void): Pick<KitFrame, "drops" | "blur"> {
    const [day, night] = [filterOf(this.of("filter")), filterOf(this.dark("filter"))];
    if (day.strange || night.strange || Math.abs(day.blur - night.blur) > 0.01) odd("a filter");
    const coats = this.#dyed("filter").map(([a, b]) => [filterOf(a), filterOf(b)] as const);
    const alike = coats.filter(
      ([a, b]) => a.drops.length === day.drops.length && b.drops.length === night.drops.length,
    );
    const count = Math.max(day.drops.length, night.drops.length);
    const drops = Array.from({ length: count }, (_, at) => {
      const both = [day.drops[at], night.drops[at]] as const;
      const [byDay, byNight] = both.map((one) =>
        one && rgbaOf(one.colour)[3] > 0.002 ? one : undefined,
      );
      const seen = byDay ?? byNight;
      if (!seen) return undefined;
      const parts = ["x", "y", "blur"] as const;
      if (byDay && byNight && parts.some((part) => Math.abs(byDay[part] - byNight[part]) > 0.01))
        odd("a filter");
      const colour = (one: CssShadow | undefined) => one?.colour ?? CLEAR;
      const dyed = alike.map(([a, b]) => [colour(a.drops[at]), colour(b.drops[at])] as const);
      return this.#shadow(seen, [colour(both[0]), colour(both[1])], dyed);
    }).filter((one) => one !== undefined);
    return {
      ...(drops.length > 0 && { drops }),
      ...(day.blur > 0 && { blur: day.blur * this.scale }),
    };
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
      const drawn = this.#shadow(shadow, [shadow.colour, other.colour], dyed);
      return drawn && (drawn.x || drawn.y || drawn.blur || drawn.spread) ? [drawn] : [];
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

/** A gradient of a drawing on one of its shapes. */
export function svgGradient(
  gradient: RawGradient,
  look: (key: string) => Look,
  place: ShapePlace,
): GradientPaint {
  return {
    kind: gradient.kind,
    transform: svgWay(gradient, place),
    stops: gradient.stops.map(({ at, key }) => {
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
