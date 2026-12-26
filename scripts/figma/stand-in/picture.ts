/**
 * Draws what is in the stand-in as HTML, the way Figma would show it: by its own numbers and not by the
 * kit's data, so that a mistake of the plugin shows. A shape is an SVG and a text is text.
 */
import type {
  Effect,
  GradientPaint,
  LineLength,
  Paint,
  Rgb1,
  ShadowEffect,
  SolidPaint,
  VariableAlias,
} from "../../../apps/figma/src/api.ts";
import { type Document, weightOf } from "./document.ts";
import {
  type Letter,
  type StandInBox,
  StandInFrame,
  type StandInNode,
  StandInPainted,
  StandInText,
  StandInVector,
  stretchesOf,
} from "./nodes.ts";

export type Mode = "Light" | "Dark";
type Four = [number, number, number, number];

const n = (x: number) => String(Math.round(x * 1000) / 1000);
const escaped = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

const written = ([r, g, b, a]: Four) =>
  `rgb(${[r, g, b].map((part) => n(part * 255)).join(" ")} / ${n(a)})`;

/** A rectangle with four corners, as path data. Corners that are too large for it shrink together. */
function rounded(x: number, y: number, width: number, height: number, corners: Four): string {
  const [w, h] = [Math.max(0, width), Math.max(0, height)];
  const [a, b, c, d] = corners;
  const less = Math.min(
    1,
    ...(
      [
        [w, a + b],
        [h, b + c],
        [w, c + d],
        [h, d + a],
      ] as const
    ).map(([side, sum]) => (sum > 0 ? side / sum : 1)),
  );
  const [tl, tr, br, bl] = corners.map((corner) => Math.max(0, corner * less)) as Four;
  const arc = (r: number, dx: number, dy: number) =>
    r > 0 ? `a${n(r)} ${n(r)} 0 0 1 ${n(dx)} ${n(dy)}` : "";
  return [
    `M${n(x + tl)} ${n(y)}H${n(x + w - tr)}${arc(tr, tr, tr)}`,
    `V${n(y + h - br)}${arc(br, -br, br)}`,
    `H${n(x + bl)}${arc(bl, -bl, -bl)}`,
    `V${n(y + tl)}${arc(tl, tl, -tl)}Z`,
  ].join("");
}

export class Picture {
  readonly #document: Document;
  readonly #mode: Mode;
  #last = 0;

  constructor(document: Document, mode: Mode) {
    this.#document = document;
    this.#mode = mode;
  }

  /** Red, green, blue and opacity as they are in this mode. */
  #parts(color: Rgb1, bound?: { color?: VariableAlias }): Four {
    const variable = bound?.color && this.#document.variable(bound.color.id);
    const { r, g, b, a = 1 } = (variable ? variable.value(this.#mode) : color) as Rgb1;
    return [r, g, b, a];
  }

  #colour(color: Rgb1, bound?: { color?: VariableAlias }): string {
    return written(this.#parts(color, bound));
  }

  /** A paint as a value for `fill`, with what has to be defined for it. */
  #paint(paint: Paint, width: number, height: number): { value: string; defs: string } {
    if (paint.type === "SOLID") {
      return { value: this.#solid(paint), defs: "" };
    }
    const id = `p${++this.#last}`;
    if (paint.type === "IMAGE") {
      const bytes = this.#document.images.get(paint.imageHash ?? "");
      const fit = paint.scaleMode === "FIT" ? "meet" : "slice";
      const source = `data:image/png;base64,${Buffer.from(bytes ?? []).toString("base64")}`;
      return {
        value: `url(#${id})`,
        defs: `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${n(width)}" height="${n(height)}"><image href="${source}" width="${n(width)}" height="${n(height)}" preserveAspectRatio="xMidYMid ${fit}"/></pattern>`,
      };
    }
    // Figma's matrix goes from the box to the gradient, and SVG's the other way.
    const [[a, c, e], [b, d, f]] = paint.gradientTransform;
    const [A, B, C, D] = [a / (width || 1), b / (width || 1), c / (height || 1), d / (height || 1)];
    const det = A * D - B * C || 1e-9;
    const back = [
      D / det,
      -B / det,
      -C / det,
      A / det,
      (C * f - D * e) / det,
      (B * e - A * f) / det,
    ];
    const stops = paint.gradientStops
      .map(
        ({ position, color, boundVariables }) =>
          `<stop offset="${n(position)}" stop-color="${this.#colour(color, boundVariables)}"/>`,
      )
      .join("");
    const matrix = `matrix(${back.map((x) => x.toFixed(6)).join(" ")})`;
    if (paint.type === "GRADIENT_ANGULAR")
      return {
        value: `url(#${id})`,
        defs: `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${n(width)}" height="${n(height)}"><g transform="${matrix}" shape-rendering="crispEdges">${this.#wedges(paint)}</g></pattern>`,
      };
    const shared = `id="${id}" gradientUnits="userSpaceOnUse" gradientTransform="${matrix}"`;
    return {
      value: `url(#${id})`,
      defs:
        paint.type === "GRADIENT_LINEAR"
          ? `<linearGradient ${shared} x1="0" y1="0" x2="1" y2="0">${stops}</linearGradient>`
          : `<radialGradient ${shared} cx="0.5" cy="0.5" r="0.5">${stops}</radialGradient>`,
    };
  }

  /** Colours round the middle of the unit square. SVG has no such gradient, so they are thin wedges of one colour. */
  #wedges({ gradientStops }: GradientPaint): string {
    const stops = gradientStops.map(({ position, color, boundVariables }) => ({
      position,
      parts: this.#parts(color, boundVariables),
    }));
    const [first] = stops;
    const count = 720;
    const point = (share: number) => {
      const [x, y] = [Math.cos(share * 2 * Math.PI), Math.sin(share * 2 * Math.PI)];
      return `${n(0.5 + 9 * x)} ${n(0.5 + 9 * y)}`;
    };
    return Array.from({ length: count }, (_, at) => {
      const share = (at + 0.5) / count;
      const before = stops.filter(({ position }) => position <= share).at(-1) ?? first;
      const after = stops.find(({ position }) => position > share) ?? before;
      if (!before || !after) return "";
      const long = after.position - before.position;
      const way = long > 0 ? (share - before.position) / long : 0;
      const parts = before.parts.map((part, at) => part + ((after.parts[at] ?? 0) - part) * way);
      return `<path d="M0.5 0.5L${point(at / count)}L${point((at + 1) / count)}Z" fill="${written(parts as Four)}"/>`;
    }).join("");
  }

  #shadow(effect: ShadowEffect, width: number, height: number, corners: Four): string {
    const { offset, radius, spread = 0 } = effect;
    const colour = this.#colour(effect.color, effect.boundVariables);
    const id = `c${++this.#last}`;
    const own = rounded(0, 0, width, height, corners);
    const far = 400;
    const around = `M${-far} ${-far}H${n(width + far)}V${n(height + far)}H${-far}Z`;
    const grown = corners.map((corner) => (corner > 0 ? Math.max(0, corner + spread) : 0)) as Four;
    const shrunk = corners.map((corner) => Math.max(0, corner - spread)) as Four;
    const soft = `style="filter:blur(${n(radius / 2)}px)"`;
    if (effect.type === "DROP_SHADOW" && effect.showShadowBehindNode) {
      const shape = rounded(offset.x, offset.y, width, height, corners);
      return `<path d="${shape}" fill="${colour}" ${soft}/>`;
    }
    if (effect.type === "DROP_SHADOW") {
      const shape = rounded(
        offset.x - spread,
        offset.y - spread,
        width + 2 * spread,
        height + 2 * spread,
        grown,
      );
      return `<clipPath id="${id}"><path clip-rule="evenodd" d="${around}${own}"/></clipPath><g clip-path="url(#${id})"><path d="${shape}" fill="${colour}" ${soft}/></g>`;
    }
    const hole = rounded(
      offset.x + spread,
      offset.y + spread,
      width - 2 * spread,
      height - 2 * spread,
      shrunk,
    );
    return `<clipPath id="${id}"><path d="${own}"/></clipPath><g clip-path="url(#${id})"><path fill-rule="evenodd" d="${around}${hole}" fill="${colour}" ${soft}/></g>`;
  }

  /** Lines inside or outside the edge, as the area between two rectangles. */
  #line(node: StandInBox, width: number, height: number, corners: Four): string {
    const [stroke] = node.strokes;
    if (!stroke) return "";
    const weights: Four = [
      node.strokeTopWeight,
      node.strokeRightWeight,
      node.strokeBottomWeight,
      node.strokeLeftWeight,
    ];
    if (weights.every((weight) => weight === 0)) return "";
    const { value, defs } = this.#paint(stroke, width, height);
    const [t, r, b, l] = weights;
    if (node.dashPattern.length > 0) {
      const inner = corners.map((corner) => Math.max(0, corner - t / 2)) as Four;
      const lines = weights.every((weight) => weight === t)
        ? [{ way: rounded(t / 2, t / 2, width - t, height - t, inner), weight: t }]
        : [
            { way: `M0 ${n(t / 2)}H${n(width)}`, weight: t },
            { way: `M${n(width - r / 2)} 0V${n(height)}`, weight: r },
            { way: `M${n(width)} ${n(height - b / 2)}H0`, weight: b },
            { way: `M${n(l / 2)} ${n(height)}V0`, weight: l },
          ];
      const pen = `fill="none" stroke="${value}" stroke-dasharray="${node.dashPattern.map(n).join(" ")}"`;
      return (
        defs +
        lines
          .filter(({ weight }) => weight > 0)
          .map(({ way, weight }) => `<path d="${way}" ${pen} stroke-width="${n(weight)}"/>`)
          .join("")
      );
    }
    const sides = [Math.min(t, l), Math.min(t, r), Math.min(b, r), Math.min(b, l)];
    const own = rounded(0, 0, width, height, corners);
    const other =
      node.strokeAlign === "OUTSIDE"
        ? rounded(
            -l,
            -t,
            width + l + r,
            height + t + b,
            corners.map((corner, at) => (corner > 0 ? corner + (sides[at] ?? 0) : 0)) as Four,
          )
        : rounded(
            l,
            t,
            width - l - r,
            height - t - b,
            corners.map((corner, at) => Math.max(0, corner - (sides[at] ?? 0))) as Four,
          );
    return `${defs}<path fill-rule="evenodd" d="${own}${other}" fill="${value}"/>`;
  }

  #svg(inside: string): string {
    return (
      inside &&
      `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" overflow="visible" style="position:absolute;left:0;top:0;overflow:visible">${inside}</svg>`
    );
  }

  #underline({ style, offset, thickness, color }: Letter["underline"]): string[] {
    const length = (value: LineLength) =>
      value.unit === "AUTO" ? "auto" : `${n(value.value)}${value.unit === "PIXELS" ? "px" : "%"}`;
    return [
      `text-decoration:underline ${style.toLowerCase()}`,
      `text-underline-offset:${length(offset)}`,
      `text-decoration-thickness:${length(thickness)}`,
      ...(color === "AUTO" ? [] : [`text-decoration-color:${this.#solid(color)}`]),
    ];
  }

  #solid({ color, opacity = 1, boundVariables }: SolidPaint): string {
    return this.#colour({ ...color, a: opacity }, boundVariables);
  }

  #ink(letter?: Letter): string {
    const [fill] = letter?.fills ?? [];
    return fill?.type === "SOLID" ? this.#solid(fill) : "transparent";
  }

  /** Letters that a gradient runs through: it lies behind the text, and is cut to those that have no colour. */
  #run({ letters, width, height }: StandInText, hugs: boolean): string[] {
    const fill = letters.flatMap(({ fills }) => fills).find(({ type }) => type !== "SOLID");
    if (!fill) return [];
    const { value, defs } = this.#paint(fill, width, height);
    const size = `width="${n(width)}" height="${n(height)}"`;
    const drawing = `<svg xmlns="http://www.w3.org/2000/svg" ${size}><defs>${defs}</defs><rect ${size} fill="${value}"/></svg>`;
    const source = `data:image/svg+xml;base64,${Buffer.from(drawing).toString("base64")}`;
    return [
      `background:url("${source}") 0 0/${n(width)}px ${n(height)}px no-repeat`,
      "background-clip:text",
      ...(hugs ? [`min-width:${n(width)}px`] : []),
    ];
  }

  #text(node: StandInText): string {
    const spans = stretchesOf(node).map(({ look, text }) => {
      const { weight, italic } = weightOf(look.font.style);
      const spacing =
        look.spacing.unit === "PIXELS"
          ? `${n(look.spacing.value)}px`
          : `${n(look.spacing.value / 100)}em`;
      const style = [
        `font:${italic ? "italic " : ""}${weight} ${n(look.size)}px "${look.font.family}"`,
        `letter-spacing:${spacing}`,
        "value" in look.line ? `line-height:${n(look.line.value)}px` : "line-height:normal",
        `color:${this.#ink(look)}`,
        ...(look.decoration === "STRIKETHROUGH" ? ["text-decoration:line-through"] : []),
        ...(look.decoration === "UNDERLINE" ? this.#underline(look.underline) : []),
        ...(look.case === "UPPER" ? ["text-transform:uppercase"] : []),
      ];
      return `<span style='${style.join(";")}'>${escaped(text)}</span>`;
    });
    const [first] = node.letters;
    const [stroke] = node.strokes;
    const edge = stroke && this.#paint(stroke, node.width, node.height).value;
    const line = first && "value" in first.line ? `${n(first.line.value)}px` : "normal";
    const hugs = node.textAutoResize === "WIDTH_AND_HEIGHT";
    const cut = node.textTruncation === "ENDING" && node.maxLines;
    const style = [
      // The letters of a line stand on it as in a browser, whatever the font of the page is.
      `font:${n(first?.size ?? 12)}px/${line} "${first?.font.family}"`,
      `color:${this.#ink(first)}`,
      `text-align:${node.textAlignHorizontal.toLowerCase()}`,
      `white-space:${hugs ? "pre" : "pre-wrap"}`,
      `text-wrap-style:${(node.textWrapStyle ?? "AUTO").toLowerCase()}`,
      ...(edge && node.strokeAlign === "OUTSIDE"
        ? [`-webkit-text-stroke:${n(node.strokeWeight * 2)}px ${edge};paint-order:stroke`]
        : edge
          ? [`-webkit-text-stroke:${n(node.strokeWeight)}px ${edge}`]
          : []),
      ...this.#run(node, hugs),
      ...(cut === 1 ? ["white-space:pre;overflow:hidden;text-overflow:ellipsis"] : []),
      ...(cut && cut > 1
        ? [
            `display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;-webkit-line-clamp:${cut}`,
          ]
        : []),
    ];
    return `<div style='position:absolute;left:0;top:0;width:${hugs ? "max-content" : `${n(node.width)}px`};${style.join(";")}'>${spans.join("")}</div>`;
  }

  /**
   * A vector where it lies in its frame. The browser puts every <svg> on a whole pixel, and a drawing of
   * several vectors would come apart, so it is moved within one that begins where the frame does.
   */
  #vector(node: StandInVector, [x, y]: readonly [number, number]): string {
    const { width, height } = node;
    const [stroke] = node.strokes;
    const fills = node.fills.map((fill) => this.#paint(fill, width, height));
    const line = stroke && this.#paint(stroke, width, height);
    const cap = { ROUND: "round", SQUARE: "square" }[node.strokeCap] ?? "butt";
    const join = { ROUND: "round", BEVEL: "bevel" }[node.strokeJoin] ?? "miter";
    const pen = line
      ? ` stroke="${line.value}" stroke-width="${n(node.strokeWeight)}" stroke-linecap="${cap}" stroke-linejoin="${join}"${node.dashPattern.length > 0 ? ` stroke-dasharray="${node.dashPattern.map(n).join(" ")}"` : ""}`
      : "";
    const paths = node.vectorPaths.flatMap(({ data, windingRule }) => {
      const rule = windingRule === "EVENODD" ? "evenodd" : "nonzero";
      const shape = (fill: string, more: string) =>
        `<path d="${data}" fill="${fill}" fill-rule="${rule}"${more}/>`;
      const filled = windingRule === "NONE" ? [] : fills.map(({ value }) => shape(value, ""));
      return pen ? [...filled, shape("none", pen)] : filled;
    });
    return this.#svg(
      `${fills.map(({ defs }) => defs ?? "").join("")}${line?.defs ?? ""}<g transform="translate(${n(x)} ${n(y)})">${paths.join("")}</g>`,
    );
  }

  /**
   * The layers in a frame of this size. A mask hides those after it where it has nothing itself, up to the
   * next mask. What cuts off its own content is a mask too, and isn't hidden.
   */
  #layers(layers: readonly StandInNode[], width: number, height: number): string {
    const isMask = (node?: StandInNode) => node instanceof StandInPainted && node.isMask;
    const stops = (node: StandInNode) =>
      isMask(node) || (node instanceof StandInFrame && node.clipsContent);
    const first = layers.findIndex(isMask);
    const [mask, ...after] = first < 0 ? [] : layers.slice(first);
    if (!(mask instanceof StandInPainted)) return layers.map((layer) => this.draw(layer)).join("");
    const end = after.findIndex(stops);
    const masked = after.slice(0, end < 0 ? after.length : end);
    // A mask may be larger than the frame, and show what lies outside it.
    const [right, bottom] = [mask.x + mask.width - width, mask.y + mask.height - height];
    const more = Math.ceil(Math.max(64, -mask.x, -mask.y, right, bottom));
    const [wide, high] = [n(width + 2 * more), n(height + 2 * more)];
    const shown = this.draw(mask, [mask.x + more, mask.y + more]);
    const image = `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}"><foreignObject width="${wide}" height="${high}"><div xmlns="http://www.w3.org/1999/xhtml">${shown}</div></foreignObject></svg>`;
    const style = [
      `position:absolute;left:${-more}px;top:${-more}px;width:${wide}px;height:${high}px`,
      `mask-image:url(&quot;data:image/svg+xml,${encodeURIComponent(image).replace(/'/g, "%27")}&quot;)`,
      `mask-mode:${mask.maskType === "LUMINANCE" ? "luminance" : "alpha"}`,
    ];
    return [
      ...layers.slice(0, first).map((layer) => this.draw(layer)),
      `<div style="${style.join(";")}"><div style="position:absolute;left:${more}px;top:${more}px">`,
      ...masked.map((layer) => this.draw(layer)),
      "</div></div>",
      this.#layers(after.slice(masked.length), width, height),
    ].join("");
  }

  /**
   * The effects on all that a layer shows: its blur, and its shadows when it has no fill that would cast
   * them. The letters, the lines and the layers in it cast them then.
   */
  #filter({ effects }: StandInPainted, isFilled: boolean): string[] {
    const all = effects.flatMap((effect): string[] => {
      if (effect.type === "LAYER_BLUR") return [`blur(${n(effect.radius / 2)}px)`];
      if (effect.type !== "DROP_SHADOW" || isFilled) return [];
      const { offset, radius, color, boundVariables } = effect;
      const lies = [offset.x, offset.y, radius / 2].map((length) => `${n(length)}px`).join(" ");
      return [`drop-shadow(${lies} ${this.#colour(color, boundVariables)})`];
    });
    return all.length > 0 ? [`filter:${all.join(" ")}`] : [];
  }

  /** A layer and all in it. Its corner goes where it is told, or where the layer lies in its parent. */
  draw(node: StandInNode, [x, y]: readonly [number, number] = [node.x, node.y]): string {
    const { width, height } = node;
    const [left, top] = node instanceof StandInVector ? [0, 0] : [x, y];
    const isBox = !(node instanceof StandInText || node instanceof StandInVector);
    const isFilled = isBox && (node as StandInBox).fills.length > 0;
    const style = [
      `position:absolute;left:${n(left)}px;top:${n(top)}px;width:${n(width)}px;height:${n(height)}px`,
      ...(node.opacity < 1 ? [`opacity:${n(node.opacity)}`] : []),
      ...(node instanceof StandInPainted ? this.#filter(node, isFilled) : []),
    ];
    let inside = "";
    if (node instanceof StandInText) inside = this.#text(node);
    else if (node instanceof StandInVector) inside = this.#vector(node, [x, y]);
    else {
      const box = node as StandInBox;
      const corners: Four = [
        box.topLeftRadius,
        box.topRightRadius,
        box.bottomRightRadius,
        box.bottomLeftRadius,
      ];
      const edge = rounded(0, 0, width, height, corners);
      const shadows = box.effects.filter((one): one is ShadowEffect => "offset" in one);
      // The last one is on top.
      const of = (type: Effect["type"]) =>
        shadows
          .filter((one) => one.type === type)
          .map((one) => this.#shadow(one, width, height, corners))
          .join("");
      const fills = box.fills.map((fill) => {
        const { value, defs } = this.#paint(fill, width, height);
        return `${defs}<path d="${edge}" fill="${value}"/>`;
      });
      const blur = box.effects.find(({ type }) => type === "BACKGROUND_BLUR");
      const round = `border-radius:${corners.map((corner) => `${n(corner)}px`).join(" ")}`;
      const behind = blur
        ? `<div style="position:absolute;inset:0;${round};backdrop-filter:blur(${n(blur.radius / 2)}px)"></div>`
        : "";
      const layers = node instanceof StandInFrame ? [...node.children] : [];
      if (node instanceof StandInFrame && node.layoutMode !== "NONE" && node.itemReverseZIndex)
        layers.reverse();
      const children = this.#layers(layers, width, height);
      const clipped =
        node instanceof StandInFrame && node.clipsContent && children
          ? `<div style="position:absolute;inset:0;overflow:hidden;${round}">${children}</div>`
          : children;
      // What is in a frame lies over the frame's line, unless the frame cuts its content off.
      const line = this.#line(box, width, height, corners);
      const isOver = node instanceof StandInFrame && node.clipsContent;
      const own = (isFilled ? of("DROP_SHADOW") : "") + fills.join("") + of("INNER_SHADOW");
      inside = `${behind}${this.#svg(own + (isOver ? "" : line))}${clipped}${isOver ? this.#svg(line) : ""}`;
    }
    return `<div data-name="${escaped(node.name)}" style="${style.join(";")}">${inside}</div>`;
  }
}
