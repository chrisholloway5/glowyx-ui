"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAttach } from "../../hooks/use-attach.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type BeamPath,
  type BeamSide,
  beamPath,
  nearestSides,
  sideLength,
} from "../../lib/beam-connector-path.js";
import { multiplier, safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, pickColors } from "../../lib/glow.js";
import { observeSize } from "../../lib/observe-size.js";
import { offsetBox } from "../../lib/offset-box.js";
import { pathMask, pulseCss } from "../../lib/path-pulse.js";

declare const process: { env: { NODE_ENV?: string } };

/** Pixels a second along the line, at speed 1. */
const PACE = 140;
/** The length of a light, in pixels. On a short line it is shorter. */
const LIGHT = 120;
/** Between two lines that join the same two nodes, in pixels. */
const APART = 16;
/** How long a node may take to come before a line without one is a mistake, in ms. */
const PATIENCE = 1000;

const css = pulseCss("[data-glowyx-beam-connector]");

type Side = "auto" | "top" | "end" | "bottom" | "start";

export interface BeamConnectorLineProps {
  /** The `id` of the node the line leaves. */
  from: string;
  /** The `id` of the node it goes to. */
  to: string;
  /** Default `"curve"`. */
  shape?: "curve" | "straight" | "step" | undefined;
  /** Pulls the middle of the line aside by so many pixels: down, or to the right when it goes down. Default `0`. */
  bend?: number | undefined;
  /** The side it leaves `from` on. Default `"auto"`: the one that is nearest to the other node. */
  fromSide?: Side | undefined;
  /** The side it comes in at `to`. Default `"auto"`. */
  toSide?: Side | undefined;
  /** An arrow at `to`, or at both ends. Default `"none"`. */
  arrow?: "none" | "end" | "both" | undefined;
  /** Default `false`. */
  dashed?: boolean | undefined;
  /** What screen readers say for the line. Default: the names of its nodes, such as "Mail to Hub". */
  label?: string | undefined;
  /** The way the light runs: to `to`, back to `from`, both ways, or not at all. Default `"forward"`. */
  flow?: "forward" | "back" | "both" | "none" | undefined;
  /** Speed of this line's light, on top of the speed of all: `0` or less is a line without light. Default `1`. */
  speed?: number | undefined;
  /** Colours of the front and the tail of the light. Default: the theme's cobalt and coral glows. */
  colors?: readonly string[] | undefined;
  /** Seconds before the first light sets out, so that several lines don't pulse as one. Default `0`. */
  delay?: number | undefined;
}

interface Node {
  id: string;
  label: string | undefined;
}

interface Store {
  addNode: (element: HTMLElement, node: Node) => () => void;
  /** Adds a line or changes it. */
  setLine: (key: string, line: BeamConnectorLineProps) => void;
  removeLine: (key: string) => void;
}

const BeamConnectorContext = createContext<Store | null>(null);

/** A line as it is drawn, with the names of the nodes it runs between, in the order it runs. */
interface Drawn {
  key: string;
  path: BeamPath;
  line: BeamConnectorLineProps;
  names: { from: string; to: string; both: boolean };
}

export interface BeamConnectorOwnProps {
  /**
   * What the whole picture shows. With it, screen readers hear a group of that name, with its lines
   * in words. Leave it out when the picture is decoration.
   */
  label?: string | undefined;
  /** Writes a line in words for screen readers. Default: "Mail to Hub", or "Mail and Hub" for one that goes both ways. */
  lineLabel?: ((names: { from: string; to: string; both: boolean }) => string) | undefined;
  /**
   * Speed multiplier for all lights: `2` is twice as fast, `0` or less holds them where they are. Default
   * `1`: 140 pixels a second along the line, however long it is.
   */
  speed?: number | undefined;
  /** Holds all lights where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
}

export type BeamConnectorProps = Omit<UseRenderComponentProps<"div">, "ref"> &
  BeamConnectorOwnProps;

const inWords: NonNullable<BeamConnectorOwnProps["lineLabel"]> = ({ from, to, both }) =>
  `${from} ${both ? "and" : "to"} ${to}`;

/** Where a side that follows the reading direction is. */
function physical(side: Side | undefined, rtl: boolean): BeamSide | null {
  if (!side || side === "auto") return null;
  if (side === "start") return rtl ? "right" : "left";
  if (side === "end") return rtl ? "left" : "right";
  return side;
}

/** The lights of a line: each with its lane, the time it takes, and whether it runs backwards. */
function lightsOf({ path, line }: Drawn, rate: number) {
  const { flow = "forward", speed = 1, delay = 0 } = line;
  if (flow === "none" || !(speed > 0) || !path.length) return [];
  const { width, height } = path.lane;
  const [along, across] = path.axis === "x" ? [width, height] : [height, width];
  const long = Math.min(LIGHT, Math.max(40, path.length / 2));
  // The light crosses the lane along one axis. On a line that winds it does so slower, by as much as
  // the line is longer, and from outside one end to outside the other.
  const way = along + long + across * 0.364;
  const duration = (way * path.length) / along / (PACE * multiplier(speed) * rate);
  const wait = safeSeconds(delay);
  const light = (back: boolean, after: number) => ({
    back: back !== path.back,
    long,
    duration,
    delay: wait + after,
  });
  if (flow === "both") return [light(false, 0), light(true, duration / 2)];
  return [light(flow === "back", 0)];
}

/**
 * Lines between any elements inside it, with light that runs along them. The layout is yours: put a
 * `BeamConnectorNode` round each element, and a `BeamConnectorLine` for each line anywhere inside.
 */
export const BeamConnector = forwardRef<HTMLElement, BeamConnectorProps>(function BeamConnector(
  { label, lineLabel = inWords, speed, paused = false, render, className, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const reduced = useReducedMotion();
  const [nodes] = useState(() => new Map<HTMLElement, Node>());
  const [lines] = useState(() => new Map<string, BeamConnectorLineProps>());
  const [drawn, setDrawn] = useState<readonly Drawn[]>([]);
  const written = useRef("[]");

  const measure = useStableCallback(() => {
    const root = ref.current;
    if (!root) return;
    const rtl = getComputedStyle(root).direction === "rtl";
    const found = new Map<string, HTMLElement>();
    for (const [element, { id }] of nodes) if (!found.has(id)) found.set(id, element);
    const nameOf = (id: string) => {
      const element = found.get(id) as HTMLElement;
      // What can be read, and not what a style element in it holds.
      // biome-ignore lint/performance/useDomNodeTextContent: textContent has the style too
      const text = element.innerText ?? element.textContent;
      return nodes.get(element)?.label ?? (text.replace(/\s+/g, " ").trim() || id);
    };
    /** Which line it is between its two nodes, whichever way it runs. */
    const pairOf = ({ from, to }: BeamConnectorLineProps) => JSON.stringify([from, to].sort());
    const pairs = new Map<string, string[]>();
    for (const [key, line] of lines) {
      const twins = pairs.get(pairOf(line));
      if (twins) twins.push(key);
      else pairs.set(pairOf(line), [key]);
    }
    const next: Drawn[] = [];
    for (const [key, line] of lines) {
      const [first, second] = [found.get(line.from), found.get(line.to)];
      const from = first && offsetBox(first, root);
      const to = second && offsetBox(second, root);
      if (!from || !to || first === second) continue;
      const [near, far] = nearestSides(from, to);
      const fromSide = physical(line.fromSide, rtl) ?? near;
      const toSide = physical(line.toSide, rtl) ?? far;
      const twins = pairs.get(pairOf(line)) as string[];
      const place = twins.indexOf(key) - (twins.length - 1) / 2;
      const room = Math.min(sideLength(from, fromSide), sideLength(to, toSide));
      const { flow = "forward", arrow = "none" } = line;
      // Without the light that says it, an arrow shows which way the line goes.
      const shows = (way: string) => reduced && (flow === way || flow === "both");
      const path = beamPath(from, to, {
        shape: line.shape ?? "curve",
        bend: Number.isFinite(line.bend) ? (line.bend as number) : 0,
        fromSide,
        toSide,
        shift: place * Math.min(APART, room / (twins.length + 1)),
        dashed: line.dashed ?? false,
        heads: {
          from: arrow === "both" || shows("back"),
          to: arrow !== "none" || shows("forward"),
        },
      });
      const names = { from: nameOf(line.from), to: nameOf(line.to) };
      const backwards = flow === "back" && arrow !== "end";
      next.push({
        key,
        path,
        line,
        names: {
          ...(backwards ? { from: names.to, to: names.from } : names),
          both: flow === "both" || arrow === "both" || (flow === "none" && arrow === "none"),
        },
      });
    }
    const text = JSON.stringify(next);
    if (text === written.current) return;
    written.current = text;
    // In the same frame as the change, or the lines would lag behind their nodes.
    flushSync(() => setDrawn(next));
  });

  const due = useRef(false);
  const soon = useCallback(() => {
    if (due.current) return;
    due.current = true;
    queueMicrotask(() => {
      due.current = false;
      measure();
    });
  }, [measure]);

  const [store] = useState<Store>(() => ({
    addNode(element, node) {
      nodes.set(element, node);
      soon();
      const stop = observeSize(element, soon);
      return () => {
        stop();
        nodes.delete(element);
        soon();
      };
    },
    setLine(key, line) {
      lines.set(key, line);
      soon();
    },
    removeLine(key) {
      lines.delete(key);
      soon();
    },
  }));

  const attach = useCallback(
    (root: HTMLElement) => {
      const stop = observeSize(root, measure);
      // What moves a node without changing its size: a word before it, a class, another order.
      const changes = new MutationObserver((records) => {
        if (records.some(({ target }) => !drawing.current?.contains(target))) measure();
      });
      changes.observe(root, {
        attributeFilter: ["class", "style", "dir", "hidden"],
        characterData: true,
        childList: true,
        subtree: true,
      });
      root.addEventListener("transitionend", soon);
      root.addEventListener("scroll", measure, { capture: true, passive: true });
      return () => {
        stop();
        changes.disconnect();
        root.removeEventListener("transitionend", soon);
        root.removeEventListener("scroll", measure, { capture: true });
      };
    },
    [measure, soon],
  );
  useAttach(ref, attach);
  // With reduced motion the lines have arrows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it is what they are drawn anew for
  useEffect(soon, [reduced, soon]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const timer = setTimeout(() => {
      const known = new Set([...nodes.values()].map(({ id }) => id));
      const missing = [...lines.values()]
        .flatMap(({ from, to }) => [from, to])
        .filter((id) => !known.has(id));
      if (missing.length > 0) {
        console.warn(
          `Glowyx UI: BeamConnector has lines to nodes that aren't there: ${[...new Set(missing)].join(", ")}. Give a BeamConnectorNode that id.`,
        );
      }
    }, PATIENCE);
    return () => clearTimeout(timer);
  }, [lines, nodes]);

  const own: Record<string, unknown> = {
    "data-glowyx-beam-connector": "",
    "data-paused": pausedValue(stopped, running),
    ...(label ? { role: "group", "aria-label": label } : undefined),
    className: cn("glowyx relative isolate", className),
    children: (
      <BeamConnectorContext.Provider value={store}>
        {children}
        {drawn.length > 0 && (
          <>
            {label && (
              <ul className="glowyx sr-only">
                {drawn.map(({ key, line, names }) => (
                  <li key={key}>{line.label ?? lineLabel(names)}</li>
                ))}
              </ul>
            )}
            <div
              ref={drawing}
              aria-hidden="true"
              className="glowyx pointer-events-none absolute inset-0 -z-10"
            >
              <svg
                aria-hidden="true"
                className="glowyx absolute inset-0 size-full overflow-visible text-[color-mix(in_oklab,var(--muted-foreground)_65%,var(--background))] forced-colors:text-[CanvasText]"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinejoin="round"
              >
                {drawn.map(({ key, path }) => (
                  <g key={key} data-beam-connector-line="">
                    <path d={path.d} />
                    {path.heads && <path d={path.heads} strokeLinecap="round" />}
                  </g>
                ))}
              </svg>
              {!reduced &&
                drawn.flatMap((one) => {
                  const { x, y, width, height, d } = one.path.lane;
                  const [front, tail] = pickColors(one.line.colors, [cobalt, coral]);
                  return lightsOf(one, rate).map((light, i) => (
                    <div
                      key={`${one.key}-${i === 0 ? "first" : "second"}`}
                      data-pulse-lane={one.path.axis}
                      data-pulse-back={light.back ? "" : undefined}
                      className="glowyx forced-colors:hidden print:hidden"
                      style={
                        {
                          inset: "auto",
                          left: x,
                          top: y,
                          width,
                          height,
                          "--glowyx-path-pulse-lines": pathMask([d], width, height, 2),
                          "--glowyx-path-pulse-duration": seconds(light.duration),
                          "--glowyx-path-pulse-delay": seconds(light.delay),
                          "--glowyx-path-pulse-length": `${Math.round(light.long)}px`,
                          "--glowyx-path-pulse-1": front,
                          "--glowyx-path-pulse-2": tail,
                        } as CSSProperties
                      }
                    >
                      <div data-pulse-light="" />
                    </div>
                  ));
                })}
            </div>
            {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
            <style {...{ href: "glowyx-beam-connector", precedence: "default" }}>{css}</style>
          </>
        )}
      </BeamConnectorContext.Provider>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});

export interface BeamConnectorNodeOwnProps {
  /** The name lines find it by. It isn't written into the page. */
  id: string;
  /** What screen readers call it in the lines. Default: the text in it. Needed for a node with a picture alone. */
  label?: string | undefined;
}

export type BeamConnectorNodeProps = Omit<UseRenderComponentProps<"div">, "ref" | "id"> &
  BeamConnectorNodeOwnProps;

/** An element that lines can go to. Pass the element itself as `render`, or put it inside. */
export const BeamConnectorNode = forwardRef<HTMLElement, BeamConnectorNodeProps>(
  function BeamConnectorNode({ id, label, render, ...props }, forwardedRef) {
    const store = useContext(BeamConnectorContext);
    const ref = useRef<HTMLElement>(null);
    const attach = useCallback(
      (element: HTMLElement) => store?.addNode(element, { id, label }),
      [store, id, label],
    );
    useAttach(ref, attach);
    return useRender({
      defaultTagName: "div",
      render,
      ref: [forwardedRef, ref],
      props: mergeProps<"div">(props, {
        "data-beam-connector-node": "",
      } as Record<string, unknown>),
    });
  },
);

/** A line between two nodes. It draws nothing where it stands: the Beam Connector round it does. */
export function BeamConnectorLine(props: BeamConnectorLineProps) {
  const store = useContext(BeamConnectorContext);
  const key = useId();
  // At every render: the store sees by itself whether anything looks different.
  useEffect(() => {
    store?.setLine(key, props);
  });
  useEffect(() => () => store?.removeLine(key), [store, key]);
  return null;
}
