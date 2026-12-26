"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  forwardRef,
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";
import { hash, seedOf } from "../../lib/seeded-random.js";

const own = (name: string) => `--glowyx-floating-reactions-${name}`;
const moves = (name: string) => `glowyx-floating-reactions-${name}`;
const one = "[data-floating-reactions-one]";

const styles = [
  // Its height is the measure for how far they rise.
  "[data-glowyx-floating-reactions]{container-type:size}",
  "[data-floating-reactions-layer]{position:absolute;inset:0}",
  // Without a width of its own, so that all in it is centred on one point, from right to left too.
  `${one}{position:absolute;width:0;display:flex;flex-direction:column;align-items:center;`,
  "line-height:1;white-space:nowrap;user-select:none}",
  "[data-floating-reactions-sign]{position:relative;display:block;width:max-content}",
  // Only the sign leans, so that names and counts are easy to read.
  `[data-floating-reactions-glyph]{display:block;rotate:var(${own("lean")})}`,
  `[data-floating-reactions-glyph] :where(svg,img){display:block;width:1em;height:1em;object-fit:contain}`,
  // The line is only seen in forced colours, which take the fill away.
  `[data-floating-reactions-name],[data-floating-reactions-count]{box-sizing:border-box;border:1px solid transparent;border-radius:99px;`,
  "font-weight:500;font-size:.75rem;line-height:1.125rem;font-variant-numeric:tabular-nums;",
  "background:color-mix(in oklab,var(--background) 80%,transparent);color:var(--foreground)}",
  "[data-floating-reactions-name]{margin-top:.25rem;padding:0 .5rem;max-width:8rem;overflow:hidden;text-overflow:ellipsis}",
  "[data-floating-reactions-count]{position:absolute;inset-inline-start:75%;top:-.5rem;min-width:1.25rem;padding:0 .25rem;text-align:center}",
  "@media (prefers-reduced-motion:no-preference){",
  `${one}{animation:${moves("rise")} var(${own("time")}) cubic-bezier(.3,.5,.6,1) both,`,
  `${moves("sway")} var(${own("time")}) ease-in-out both,${moves("show")} var(${own("time")}) linear both}}`,
  // Spread over the way that the others go.
  "@media (prefers-reduced-motion:reduce){",
  `${one}{animation:${moves("fade")} var(${own("time")}) linear both;transform:translateX(var(${own("b")}));`,
  `translate:0 calc(var(${own("rise")})*var(${own("still")})*-1)}}`,
  "@media print{[data-floating-reactions-layer]{display:none}}",
  // `translate` comes before `scale`, which would shorten the way in a transform.
  `@keyframes ${moves("rise")}{from{translate:0 0}to{translate:0 calc(var(${own("rise")})*-1)}}`,
  `@keyframes ${moves("sway")}{from{transform:translateX(var(${own("a")}))}33%{transform:translateX(var(${own("b")}))}`,
  `67%{transform:translateX(var(${own("c")}))}to{transform:translateX(var(${own("b")}))}}`,
  `@keyframes ${moves("show")}{0%{opacity:0;scale:.4}10%{opacity:1;scale:1.12}18%{scale:1}65%{opacity:1}to{opacity:0;scale:.9}}`,
  `@keyframes ${moves("fade")}{from,to{opacity:0}12%,75%{opacity:1}}`,
].join("");

/** How long one stays with reduced motion, in seconds: a second, and its way in and out. */
const STILL = 1.4;
/** Equal ones that come within so many milliseconds rise as one. */
const TOGETHER = 100;
/** So long is counted before the first summary is spoken, and then between two, in milliseconds. */
const COUNTED = 1000;
const QUIET = 10_000;
/** So many ids are remembered. A socket repeats its last ones, not those of an hour ago. */
const KNOWN = 1000;
/** The furthest that one rises, in a layer as high as a page. */
const HIGHEST = 480;

const sizes = {
  sm: "var(--glowyx-floating-reactions-size,1.25rem)",
  md: "var(--glowyx-floating-reactions-size,1.75rem)",
  lg: "var(--glowyx-floating-reactions-size,2.5rem)",
};

export type FloatingReactionsPlace = "start" | "center" | "end" | Element;

export interface FloatingReactionOptions {
  /** Its own name on every screen: the same id is shown once, and goes the same way for everybody. */
  id?: string | number | undefined;
  /** Who sent it. Shown with `names`. */
  name?: string | undefined;
  /** What it is, for a screen reader: `"heart"`. An emoji has a name already, an icon needs one. */
  label?: string | undefined;
  /** Where it rises, in place of the layer's `from`. */
  from?: FloatingReactionsPlace | null | undefined;
}

export interface FloatingReaction extends FloatingReactionOptions {
  id: string | number;
  /** An emoji, an icon or a small picture. */
  reaction: ReactNode;
}

export interface FloatingReactionsActions {
  /** Lets one rise: `send("❤️")`, or `send(<StarIcon />, { label: "star", from: button })`. */
  send: (reaction: ReactNode, options?: FloatingReactionOptions) => void;
}

export interface FloatingReactionsOwnProps {
  /** Gets `send`, for presses and for a socket. */
  actionsRef?: Ref<FloatingReactionsActions> | undefined;
  /** The newest reaction, when you keep it as state. It rises when its `id` is a new one. */
  latest?: FloatingReaction | null | undefined;
  /**
   * Where they rise: in a column at one side or in the middle, or from an element such as the button
   * that was pressed. Default `"end"`.
   */
  from?: FloatingReactionsPlace | null | undefined;
  /** How large they are: 20, 28 or 40px, a little more or less for each. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** How long each can be seen, in seconds, from 0.5 to 10. Default `2.4`. */
  duration?: number | undefined;
  /** How wide the column is that they sway in, in pixels, from 0 to 600. Default `80`. */
  lane?: number | undefined;
  /** At most so many at once, from 1 to 60. Default `24`. */
  max?: number | undefined;
  /** Shows who sent each, in small words below it. Default `false`. */
  names?: boolean | undefined;
  /** Tells a screen reader how many came, every ten seconds at most. Default `true`. */
  announce?: boolean | undefined;
  /** What it is told: how many, and which, the most frequent first. Default `"3 reactions: 👏, ❤️"`. */
  summaryLabel?: ((count: number, kinds: readonly string[]) => string) | undefined;
}

export type FloatingReactionsProps = Omit<UseRenderComponentProps<"div">, "ref" | "children"> &
  FloatingReactionsOwnProps;

/** One that can be seen. */
interface Shown {
  key: number;
  at: number;
  count: number;
  reaction: ReactNode;
  word: string | undefined;
  name: string | undefined;
  from: FloatingReactionsPlace;
  style: CSSProperties;
  timer: ReturnType<typeof setTimeout>;
}

const summary = (count: number, kinds: readonly string[]) =>
  `${count === 1 ? "1 reaction" : `${count} reactions`}${kinds.length ? `: ${kinds.slice(0, 5).join(", ")}` : ""}`;

const px = (value: number) => `${Number(value.toFixed(1))}px`;

/**
 * Lets reactions rise and drift away over a stream, a call or a page. It lies over all of its parent,
 * which needs `position: relative`, and every press goes through it.
 */
export const FloatingReactions = forwardRef<HTMLElement, FloatingReactionsProps>(
  function FloatingReactions(
    {
      actionsRef,
      latest,
      from = "end",
      size = "md",
      duration = 2.4,
      lane = 80,
      max = 24,
      names = false,
      announce = true,
      summaryLabel = summary,
      render,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const layer = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();
    const { announce: say, region } = useAnnounce({ delay: 0 });

    const [shown, setShown] = useState<readonly Shown[]>([]);
    /** The same list, known at once: a thousand can come before the next render. */
    const now = useRef<readonly Shown[]>([]);
    const put = (list: readonly Shown[]) => {
      now.current = list;
      setShown(list);
    };
    const sent = useRef(0);
    // The one that is there when the layer comes has been and gone, as after a reload.
    const [known] = useState(() => new Set(latest ? [latest.id] : []));
    const news = useRef({
      count: 0,
      kinds: new Map<string, number>(),
      at: Number.NEGATIVE_INFINITY,
      timer: undefined as ReturnType<typeof setTimeout> | undefined,
    });

    useEffect(() => {
      const waiting = news.current;
      return () => {
        clearTimeout(waiting.timer);
        waiting.timer = undefined;
        for (const { timer } of now.current) clearTimeout(timer);
        // For StrictMode, and for a page that is only put aside: nobody would take them away any more.
        now.current = [];
        setShown([]);
      };
    }, []);

    const speak = useStableCallback(() => {
      const { count, kinds } = news.current;
      const often = [...kinds].sort(([, a], [, b]) => b - a).map(([kind]) => kind);
      news.current = { count: 0, kinds: new Map(), at: performance.now(), timer: undefined };
      if (announce) say(summaryLabel(count, often));
    });
    const count = (word: string | undefined) => {
      const waiting = news.current;
      waiting.count++;
      if (word) waiting.kinds.set(word, (waiting.kinds.get(word) ?? 0) + 1);
      waiting.timer ??= setTimeout(
        speak,
        Math.max(COUNTED, waiting.at + QUIET - performance.now()),
      );
    };

    const time = reduced ? STILL : within(duration, 0.5, 10, 2.4);

    /** All that is different from one to the next, by its id or else by its turn. */
    const styleOf = (id: string | number, place: FloatingReactionsPlace): CSSProperties => {
      const seed = seedOf(String(id));
      const half = within(lane, 0, 600, 80) / 2;
      /** A share of half the lane, to either side. */
      const across = (salt: number, share: number) => (hash(seed, salt) * 2 - 1) * half * share;
      const middle = across(1, 0.6);
      const swing = across(2, 0.4);
      const height = 0.75 + hash(seed, 3) * 0.25;
      const vars: Record<string, string> = {
        [own("time")]: `${time}s`,
        [own("a")]: px(middle),
        [own("b")]: px(middle + swing),
        [own("c")]: px(middle - swing),
        [own("lean")]: `${((hash(seed, 4) * 2 - 1) * 14).toFixed(1)}deg`,
        [own("still")]: (hash(seed, 5) * 0.7).toFixed(2),
        fontSize: `calc(${sizes[size]}*${(0.88 + hash(seed, 6) * 0.24).toFixed(2)})`,
      };
      if (typeof place !== "string") {
        const box = layer.current?.getBoundingClientRect() ?? new DOMRect();
        const start = place.getBoundingClientRect();
        // Outside of the layer it couldn't be seen: then it comes in over the nearest edge.
        const left = within(start.left + start.width / 2 - box.left, 0, box.width, 0);
        const top = within(start.top + start.height / 2 - box.top, 0, box.height, 0);
        vars.left = px(left);
        vars.top = px(top);
        vars[own("a")] = "0px";
        vars[own("rise")] = px(Math.min(top, HIGHEST) * height);
      } else {
        // Room for the lane, and for half of what stands at its edge: a sign with a count, or a name.
        const edge = `calc(${px(half)} + ${names ? "4.75rem" : "2.75rem"})`;
        if (place === "center") vars.left = "50%";
        else vars[place === "start" ? "insetInlineStart" : "insetInlineEnd"] = edge;
        vars.bottom = "0.5rem";
        vars[own("rise")] = `calc(min(100cqh,${HIGHEST}px)*${height.toFixed(2)} - 2rem)`;
      }
      return vars as CSSProperties;
    };

    const send = useStableCallback(
      (reaction: ReactNode, options: FloatingReactionOptions = {}): void => {
        const { id, name, label, from: ownPlace } = options;
        const page = layer.current?.ownerDocument;
        if (!page) return;
        if (id !== undefined) {
          if (known.has(id)) return;
          known.add(id);
          const [first] = known;
          if (first !== undefined && known.size > KNOWN) known.delete(first);
        }
        // Saved up, they would come as a shower when somebody comes back.
        if (page.visibilityState === "hidden") return;

        const isText = typeof reaction === "string" || typeof reaction === "number";
        const word = label ?? (isText ? String(reaction) : undefined);
        const place = ownPlace ?? from ?? "end";
        count(word);

        const at = performance.now();
        const list = now.current;
        const isFull = list.length >= Math.round(within(max, 1, 60, 24));
        const early = (time * 1000) / 2;
        const isTwin = (other: Shown) =>
          word !== undefined &&
          other.word === word &&
          other.from === place &&
          (!names || other.name === name) &&
          at - other.at < (isFull ? early : TOGETHER);
        // The youngest one: it has the longest way before it.
        const twin = list.filter(isTwin).pop();
        if (twin) {
          put(list.map((other) => (other === twin ? { ...twin, count: twin.count + 1 } : other)));
          return;
        }
        const [oldest] = list;
        if (isFull && oldest) {
          // Or in a storm each would be pushed out as soon as it has come.
          if (at - oldest.at < early) return;
          clearTimeout(oldest.timer);
        }
        const key = ++sent.current;
        const timer = setTimeout(
          () => put(now.current.filter((other) => other.key !== key)),
          time * 1000,
        );
        const next: Shown = {
          key,
          at,
          count: 1,
          reaction,
          word,
          name,
          from: place,
          style: styleOf(id ?? key, place),
          timer,
        };
        put([...(isFull ? list.slice(1) : list), next]);
      },
    );
    useImperativeHandle(actionsRef, () => ({ send }), [send]);
    // Each render, since only its id says whether it is a new one.
    useEffect(() => {
      if (latest) send(latest.reaction, latest);
    }, [latest, send]);

    const ownProps: Record<string, unknown> = {
      "data-glowyx-floating-reactions": "",
      className: cn(
        "glowyx pointer-events-none absolute inset-0 overflow-clip rounded-[inherit]",
        className,
      ),
      style,
      children: (
        <>
          <div ref={layer} data-floating-reactions-layer="" aria-hidden="true">
            {shown.map(({ key, count, reaction, name, style: way }) => (
              <span key={key} data-floating-reactions-one="" style={way}>
                <span data-floating-reactions-sign="">
                  <span data-floating-reactions-glyph="">{reaction}</span>
                  {count > 1 && <span data-floating-reactions-count="">{count}</span>}
                </span>
                {names && name && <span data-floating-reactions-name="">{name}</span>}
              </span>
            ))}
          </div>
          {region}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-floating-reactions", precedence: "default" }}>{styles}</style>
        </>
      ),
    };
    return useRender({
      defaultTagName: "div",
      render,
      ref,
      props: mergeProps<"div">(props, ownProps),
    });
  },
);
