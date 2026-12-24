# Glowyx UI: effects (milestone 6), design

Date: 2026-12-23. Status: approved. It binds to the library spec (`2026-12-22-glowyx-ui-library-design.md`), the visual-direction document and milestone 4's Global Constraints, which carry over unless this document says otherwise.

## 1. Intent

Milestone 6 adds the 19 effects of the library spec that don't exist yet, and brings the two that do, Aurora and Gradient Text, under the same rules. They ship like every component: in the npm package, in the copy registry and in the docs.

| Kind | Effects |
|---|---|
| Text | Split Text, Blur Text, Typewriter, Count Up, Scramble Text, Shimmer Text, Rotating Text, and Gradient Text |
| Backgrounds | Particles, Grid Pattern, Waves, Beams, and Aurora |
| Interactive | Magnetic, Tilt Card, Spotlight Card, Dock, Border Beam, Marquee, Click Burst, Animated List |

They are for React developers who drop an effect into a landing page or an app. The people who then visit that page must be able to read it, stop it, and use it with a keyboard or a screen reader.

One idea holds the set together: **every effect is made of light.** Letters arrive hot and cool to ink. A lamp follows the pointer. A front of light crosses a sheet of dots. The colours are the theme's cobalt, coral and sun, on near-white or near-black.

## 2. Goals, non-goals, anti-goals

Goals:

1. **Nineteen effects that look finished with no props set,** in light and dark mode.
2. **One vocabulary.** The same idea has the same prop name, unit and behaviour in all twenty-one (§4.1).
3. **Text stays text.** It is read once, copied once, spelled right, and nothing around it moves (§4.7).
4. **Everything that keeps moving can be stopped** by the page, and stops by itself where nobody sees it (§4.5, §4.14).
5. **They work before script and without it.** Reveals play from the server's HTML. The rest show a finished still.
6. **Many people can build them at once** (§9).

Non-goals for this milestone:

- **More effects,** and variants of these: exit animations in Animated List, vertical Marquee and Dock, a choice of transitions in Rotating Text.
- **WebGL.** Canvas 2D is used once, in Particles.
- **A shared animation API for users.** The new hooks are not exported from the package.
- **An editable playground.** That is milestone 7. Props are plain values so that it can be built.

Anti-goals (library spec §4):

- **Copying.** Generic names and behaviours are fine. No effect re-creates another library's particular design. "Not chosen" in each section of §6 names the well-known looks that were left alone.
- **Effects that hurt:** motion that ignores `prefers-reduced-motion`, runs off screen or in a hidden tab, or drops frames on an ordinary laptop.
- **Pretty but unreadable.** Text painted with light or lying on it keeps its contrast (§4.7, §4.10).
- **A dependency for everyone.** No new package.

## 3. Approaches and constraints

### 3.1 Approaches

| | A. CSS first, then small scripts of our own | B. An animation library, such as Motion | C. Canvas or WebGL for everything that shines |
|---|---|---|---|
| **Install** | Nothing added | One more package for every user, and for every copied file | Nothing, or a WebGL helper |
| **Before script** | Reveals play and stills show from the server's HTML | Nothing moves until hydration. Text that starts hidden stays hidden if the script fails | An empty box |
| **Main thread** | Backgrounds, Border Beam and Marquee run on the compositor | Mostly on the main thread, one frame loop for all | A frame loop for each effect |
| **Reduced motion, print, forced colours** | Media queries, true from first paint | Script, true after hydration | Script |
| **Theme colours** | `var()` works | `var()` works | A canvas can't read `var()` |
| **Upkeep** | About a dozen small shared files (§4.3), tested | Less code of ours, more upgrades | The most code |

**Recommendation: A.** Each effect uses the first of these that can do the job: a CSS animation, the Web Animations API, a small `requestAnimationFrame` loop, a canvas. Only Border Beam and Animated List's moves need the second, the pointer effects and Marquee's glide the third, and Particles the fourth.

### 3.2 Constraints

- **React `^18.2 || ^19`.** `forwardRef`, no `ref` in props, types that compile against `@types/react` 18.3 and 19, with `exactOptionalPropertyTypes` on.
- **Tailwind 4,** and a prebuilt `styles.css` for pages without it (§4.13).
- **Browsers:** Chrome 111, Safari 16.4, Firefox 128 (§4.11).
- **Server rendering:** no `window` or `document` at module scope or during render. Nothing random or time-based in the first render.
- **WCAG 2.2 AA,** above all 1.4.3, 1.4.13, 2.2.2, 2.3.1, 2.4.7, 2.5.3 and 2.5.8.
- **One source, both routes.** A copied effect installs nothing but what core components already use: Base UI and `cn`.

### 3.3 Where the figures come from

Every value in this document was chosen by looking at trial builds, and every figure was measured on them, in Playwright's Chromium 161, Firefox 162 and WebKit 27.2 on Windows, headless and drawing in software. "All three engines" means those. "The slowed CPU" means Chromium with its processor slowed four times. The trials were type-checked against React 18.3 and 19 and run in React 18.2 and 19.3. No floor version, no real Safari and no graphics card was used. §10 lists what that leaves open.

## 4. What every effect shares

### 4.1 Names, units and defaults

Two rules decide most names:

- **`speed` is a multiplier.** The default is 1, and 2 is twice as fast. A bigger `speed` is never slower, and 0 or less holds still.
- **A prop counted in seconds is never called `speed`.** It is `duration`, `stagger`, `delay` or `interval`.

| Prop | Unit | Meaning | Where, with the default |
|---|---|---|---|
| `speed` | multiplier | How fast it moves. The doc comment says what 1 is | Aurora, Particles, Grid Pattern, Waves, Beams, Border Beam, Marquee, Typewriter: 1 |
| `duration` | seconds | One piece's change, or one cycle of a loop | Split Text .8, Blur Text .8, Animated List .7, Count Up 1.4, Scramble Text .18; loops: Shimmer Text 3.2, Gradient Text 6 |
| `stagger` | seconds | From one piece to the next | Split Text .03 or .08, Blur Text .08, Animated List .08, Scramble Text .022. Shortened in long content, unless the caller sets it |
| `delay` | seconds | Wait before the first piece | Split Text, Blur Text, Animated List, Typewriter, Count Up, Scramble Text: 0 |
| `interval` | seconds | How long a finished text or word stays before the next change begins | Typewriter, Rotating Text: 2 |
| `loop` | boolean | Start again after the last text or word | Typewriter, Rotating Text: `true` |
| `replay` | boolean | Play again each time it comes back into view | Every effect that plays once: `false`. Typewriter with several texts ignores it |
| `paused` | boolean | Stop moving | Every continuous effect: `false` (§4.5) |
| `color` | a CSS colour | An effect with one light | Animated List, Count Up, Magnetic, Dock |
| `colors` | `readonly string[]` | An effect with several | All the others (§4.8) |
| `distance` | px | The furthest something travels | Magnetic 8, Click Burst 56 |
| `reach` | px | How far outside its edge an effect answers | Magnetic 32 |
| `gap` | px | From one item, dot or line to the next | Grid Pattern 24 or 40, Marquee 48 |
| `size` | px | Radius of a light | Spotlight Card 220 |
| `length`, `width` | px | Of the lit line | Border Beam 140 and 2 |
| `fade` | px | Width of the soft ends | Marquee 64 |
| `blur` | px | Softness of a large light | Aurora 80 |
| `softness` | share of the font size | Softness of text | Blur Text .1 |
| `tilt` | degrees | The furthest a card turns | Tilt Card 6 |
| `density`, `magnification` | multiplier | How many, how big | Particles 1, Dock 1.4 |
| `intensity` | 0 to 1 | How much light comes through | Spotlight Card .14 |
| `count` | a number | How many beads | Click Burst 18 |
| `quiet` | boolean | Fade small marks behind text in the middle | Particles, Grid Pattern: `true` |
| `label` | text | What assistive tech reads | Typewriter, Rotating Text (optional); Dock and DockItem (required) |
| `format`, `locale` | `Intl` | As in the charts | Count Up |

**Numbers that make no sense never break a page.**

| Kind | Rule |
|---|---|
| `speed` | 0, negative or `NaN` holds the effect still, exactly as `paused` does. Infinite counts as 1 |
| `density` | 0, negative, infinite or `NaN` counts as 1 |
| Seconds | Negative, infinite or `NaN` counts as 0. A loop whose `duration` is 0 stands still |
| Everything else | Held to the range its section gives. `NaN` counts as the default |

Make each prop safe before any arithmetic with it, not after: a negative `delay` would otherwise shorten the times it is added to, and one `NaN` would turn a whole sum into `NaN`. `lib/effect-numbers.ts` has a function for each rule (§4.3).

**Doc comments:** one per prop, with the unit first and the default last, as in the code blocks of §6. The docs tables use the same words.

### 4.2 The component pattern

- **One file per effect,** `packages/ui/src/components/effects/<slug>.tsx`, starting with `"use client"`. It exports `<Name>`, `<Name>OwnProps` and `<Name>Props`. Dock also exports `DockItem` with its two types. It exports nothing else: each effect has a path of its own in the package, so whatever its file exports is public, and the build check refuses a name that `index.ts` lacks. A helper that is worth a test goes into `lib/`.
- **Root:** Base UI's `useRender` and `mergeProps`, so it takes `render`, `className`, `style`, `ref` and every native prop. Tilt Card and Spotlight Card draw Card's root themselves, from `lib/card-classes.ts` and with its `data-slot` (§6.14).
- **Attributes and names:** the root has `data-glowyx-<slug>`, inner pieces `data-<slug>-<piece>`. Custom properties start with `--glowyx-<slug>-`, keyframes with `glowyx-<slug>-`. In §6, `-x` after a full name is short for the same prefix.
- **Classes:** what a caller may want to override is a whole Tailwind class in the source, never built from pieces, and `cn` merges the caller's `className` last. A class that sets an effect's custom property, such as `[--glowyx-beams-mix-2:30%]`, counts too.
- **The class `glowyx`** stands first on the root and on every piece inside that has a Tailwind class, the `sr-only` copy included. It is a mark, not a utility: the prebuilt stylesheet reaches only elements that have it or a `data-slot` (§4.13). An effect has no `data-slot`, because the stylesheet takes the size and weight off a heading that has one. The roots of the two cards are the exception: they are Cards, and have `data-slot="card"` in place of the mark. Where a class list in §6 leaves the mark out, it is still there.
- **Optional properties end in `| undefined`,** in props, in hook options and in internal interfaces: `speed?: number | undefined;`.
- **Sides are logical:** `start-0` and `ms-2`, never `left-0` and `ml-2`. A side that is physical on purpose goes into the effect's CSS.
- **No `dark:` class** (§4.8), and `outline-hidden` only behind a focus variant: `focus-visible:outline-hidden`. An element that must never show an outline of its own, such as Dock's scrolling section, has `outline-none`.
- **No import from another component's file.** People may have a `card.tsx` or a `button.tsx` of their own and keep it. What components share is in `lib/` or `hooks/`.
- **A listener on `document` or `window` never takes for granted that the event's target is an element.** It can be the document or the window, and a `relatedTarget` can be `null`: ask `target instanceof Element` before `closest` or `matches`, and `instanceof Node` before `contains`.

Tests hold the rules on classes, properties and imports, in the docs' examples too where they can be broken there: `e2e/scope.spec.ts` in the package, and `package/optional-props`, `a11y/logical-sides`, `a11y/focus-outlines`, `theme/host-classes`, `package/entry-points` and `registry/build` under `scripts/`.

A continuous CSS effect looks like this. The others differ in their middle, not in this frame:

```tsx
export const Beams = forwardRef<HTMLElement, BeamsProps>(function Beams(
  { colors, speed, paused = false, render, className, style, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const [first, second, third] = pickColors(colors, [cobalt, coral, sun]);

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-beams": "",
    "data-paused": pausedValue(stopped, running),
    className: cn(
      "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
      "forced-colors:hidden print:hidden",
      className,
    ),
    style: {
      "--glowyx-beams-1": first,
      "--glowyx-beams-2": second,
      "--glowyx-beams-3": third,
      ...style,
    } as CSSProperties,
    children: (
      <>
        {/* The three beams of §6.12, each with its place, its lean and its own seconds(… / rate). */}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-beams", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});
```

**Our own props go last in `mergeProps`,** in all twenty-one. Nobody can then replace an effect's children, its `aria-hidden` or its state attributes by accident. The caller still wins on `className` and `style`, which are merged before that. Handlers are merged, never replaced: ours runs first, then the caller's. An own prop that is `undefined` still overrides, so leave out the key where the caller may decide. That is so once: Animated List keeps a caller's `role`.

**The `<style>` element**
- React 18 escapes `& < > " '` in a server-rendered `<style>`, and the browser then drops the rule. So the CSS has no nesting, no child combinator, no quoted string and no `@property`. An empty box is `content: no-open-quote`; a glyph comes from `content: attr(…)`.
- **Every selector starts with its own effect:** `[data-glowyx-<slug>]` or `[data-<slug>-<piece>]`. `data-reveal`, `data-paused` and `data-state` are common names, and an ancestor that carries one must change nothing.
- It is one string without line breaks. The CSS in §6 is broken into lines to be read.
- React 18 leaves one `<style>` in every instance. React 19 moves it to `<head>` and keeps one per `href`. Neither restarts an animation. In React 18 the root's `textContent` therefore includes the CSS: tests must not compare it.
- A strict Content Security Policy needs `'unsafe-inline'` for styles, as the docs already say.

**Rules of that CSS against our classes.** With Tailwind, classes sit in a cascade layer, and any rule in the `<style>` beats them. In the prebuilt stylesheet they sit in no layer, each counts as one class, and the more specific rule wins. So:
- a rule that must beat one of our classes has at least two attribute selectors, or an attribute and a pseudo-class;
- a rule that a class must be able to change reads a custom property, and the class sets the property. `rtl:` classes work that way. An `rtl:[animation-direction:reverse]` did nothing.

**StrictMode and clean-up.** Work starts in an effect or a ref attachment and is undone in its clean-up. There is no "already started" ref: with one, StrictMode's second run finds the first cancelled and does nothing. Animations made in script are cancelled on unmount: 78 left running on removed elements cost Chromium 457 ms of main thread a second on the slowed CPU.

### 4.3 Shared files

| File | What it gives | Used by |
|---|---|---|
| `hooks/use-attach.ts` | `useAttach` (§4.4) | `useReveal`, `usePointerFollow`, Animated List, Particles, Border Beam, Marquee |
| `hooks/use-in-view.ts` | `useInView`, as 0.1.0 has it (§4.4) | `useRunning` |
| `hooks/use-running.ts` | `useRunning`, `useSpeed`, `pausedValue` (§4.5) | every continuous effect |
| `hooks/use-frame.ts` | `useFrame` (§4.5) | Particles, Marquee |
| `hooks/use-reveal.ts` | `useReveal` (§4.6) | Split Text, Blur Text, Animated List, Typewriter, Count Up, Scramble Text |
| `hooks/use-pointer-follow.ts` | `usePointerFollow` (§4.9) | Magnetic, Tilt Card, Spotlight Card, Dock |
| `hooks/use-format-locale.ts` | `useFormatLocale`, moved out of `chart-parts.tsx`, where it is `useChartLocale` | the charts, Count Up |
| `lib/glow.ts` | `cobalt`, `coral`, `sun`, `deepen`, `pickColors` (§4.8) | every effect |
| `lib/effect-numbers.ts` | `multiplier`, `within`, `safeSeconds`, `seconds` | every effect with a number among its props |
| `lib/text-pieces.ts` | `TextChildren`, `textOf`, `textPieces`, `rightToLeft`, `cutInOrder` (§4.7) | Split Text, Blur Text, Typewriter, Scramble Text |
| `lib/card-classes.ts` | `cardClasses`, the whole class string of Card's root, `holdHiddenInputs` and `min-w-0` included, moved out of `card.tsx` | Card, Tilt Card, Spotlight Card |
| `lib/dock-lens.ts` | `range`, `push`, `fit` and the type `DockLabel`, without React | Dock alone |
| `lib/particle-field.ts` | `createField` | Particles alone |

- **None is exported from the package.** Each is a registry item of its own (`registry:hook` or `registry:lib`), because copied effects import them. The registry script finds an effect's items from its imports, so nobody lists them by hand.
- **`lib/` files have no `"use client"`,** and every hook here has it. The build check enforces both.
- **The glow tokens travel with `glow`.** The registry adds them to any source that names `glow-1`, and only `glow.ts` does. `--glow-dark` (§4.8) comes with each source that reads it. Every `var()` keeps its fallback, because a theme may lack the token.
- **`effect-numbers`, not `numbers`:** the file lands in the user's own `lib` folder, where a `numbers.ts` may already be.

```ts
// lib/effect-numbers.ts
/** A multiplier that is safe to divide by: anything but a positive, finite number counts as 1. */
export function multiplier(value: number | undefined): number {
  return value !== undefined && value > 0 && Number.isFinite(value) ? value : 1;
}

/** A number held between two ends. `NaN` counts as `fallback`, the prop's default. */
export function within(value: number, low: number, high: number, fallback: number): number {
  return Number.isNaN(value) ? fallback : Math.min(high, Math.max(low, value));
}

/** Seconds that are safe to calculate with. Negative, infinite or not a number counts as 0. */
export function safeSeconds(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** Seconds as CSS writes them. */
export function seconds(value: number): string {
  return `${Number(safeSeconds(value).toFixed(4))}s`;
}
```

```ts
// hooks/use-format-locale.ts
"use client";

import { useSyncExternalStore } from "react";

const subscribeNothing = () => () => {};

/** `locale`, or "en-US" until hydration ends and the visitor's own after it: server and browser agree. */
export function useFormatLocale(locale: Intl.LocalesArgument | undefined): Intl.LocalesArgument {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  return locale ?? (hydrated ? undefined : "en-US");
}
```

### 4.4 `useAttach`

Every root takes `render`, so its element can change: a heading level from a prop, or `render={href ? <a /> : <div />}`. A hook that attaches once keeps watching the element that left, and a held reveal stays invisible for good. `useAttach` finds the new element. It costs one comparison after each commit and no extra render.

```ts
"use client";

import { type RefObject, useEffect, useRef } from "react";

/**
 * Runs `attach` on the element in `ref`, and the cleanup it returns when the component unmounts or
 * `attach` changes. Also when the element itself is replaced, as a new `render` tag does: React
 * then puts another element in the same ref, and an effect that depends on the ref never hears of it.
 * Keep `attach` stable with `useCallback`.
 */
export function useAttach<E extends Element>(
  ref: RefObject<E | null>,
  attach: (element: E) => (() => void) | undefined,
): void {
  const held = useRef<{
    element: E;
    attach: unknown;
    detach: (() => void) | undefined;
  } | null>(null);

  // No dependencies on purpose: comparing after every commit is what finds the new element.
  useEffect(() => {
    const element = ref.current;
    if (held.current?.element === element && held.current?.attach === attach) return;
    held.current?.detach?.();
    held.current = element && { element, attach, detach: attach(element) };
  });

  useEffect(
    () => () => {
      held.current?.detach?.();
      held.current = null;
    },
    [],
  );
}
```

Use it for every observer and listener that belongs to an element. `useInView` stays as 0.1.0 has it: it follows a late or replaced element by itself, and it says `false` when the element goes, which `useAttach` doesn't report.

### 4.5 Moving and stopping

An effect that keeps moving by itself is **continuous**: Aurora, Gradient Text, Typewriter with several texts, Shimmer Text, Rotating Text, Particles, Grid Pattern, Waves, Beams, Border Beam, Marquee. All of them take `paused` and stop when off screen and in a hidden tab.

An effect that plays once or answers a person is not, and has no `paused`: the reveals, Count Up, Scramble Text, the pointer effects and Click Burst.

```ts
// hooks/use-running.ts
"use client";

import { type RefObject, useState } from "react";
import { multiplier } from "../lib/effect-numbers.js";
import { useInView } from "./use-in-view.js";
import { usePageVisible } from "./use-page-visible.js";

/** `true` while an effect should move: on screen, in a visible tab, and not stopped. */
export function useRunning(ref: RefObject<Element | null>, stopped = false): boolean {
  const inView = useInView(ref);
  const visible = usePageVisible();
  return inView && visible && !stopped;
}

/**
 * What `speed` and `paused` come to. `stopped` is `true` when `paused` is set or the speed is 0 or
 * less. Divide durations by `rate`. A stopped effect keeps the rate it had: with another duration
 * it would jump to another place.
 */
export function useSpeed(speed = 1, paused = false): { rate: number; stopped: boolean } {
  const moves = speed > 0;
  const [last, setLast] = useState(moves ? multiplier(speed) : 1);
  const rate = moves ? multiplier(speed) : last;
  if (rate !== last) setLast(rate);
  return { rate, stopped: paused || !moves };
}

/** The root's `data-paused`: `"asked"` when the page stopped it, `""` for any other reason, absent while it runs. */
export function pausedValue(stopped: boolean, running: boolean): "asked" | "" | undefined {
  if (stopped) return "asked";
  return running ? undefined : "";
}
```

An effect without a `speed` hands its `paused` to `useRunning` and `pausedValue` as it is.

| `data-paused` | When | What it means |
|---|---|---|
| absent | it runs | |
| `""` | off screen, in a hidden tab, before hydration, or without script. Typewriter's first text is the exception: it types without script, and `useReveal` holds it (§6.4) | Nobody is looking. Freeze where it is and go on from there |
| `"asked"` | `paused` is set or `speed` is 0 or less, on the server too | Somebody asked the page to stop. Leave something that can be looked at and read |

What `asked` leaves:

| Effect | With `paused`, or `speed` 0 |
|---|---|
| Aurora, Gradient Text, Particles, Grid Pattern, Waves, Beams, Border Beam | Freezes where it is |
| Typewriter | The current text whole, no caret |
| Rotating Text | Finishes the change it is in, at most .56 s, then one whole word |
| Shimmer Text | The light goes out |
| Marquee | Stops at once and becomes a row people scroll by hand |

- **The CSS sets `animation-play-state: paused` from `[data-paused]`.** A paused animation costs nothing measurable in any engine. Chromium does not stop a main-thread animation that is off screen, so pausing it is what saves the work.
- **The rules for a state win.** `armed`, `done` and `paused` rules are `!important` where a more specific rule sets the same animation. Two faults in trial builds came from that contest.
- **`paused` stops everything under the root,** script-made animations included. §8.3 has the check. A Rotating Text needs up to 1.2 s to come to rest; every other effect is still within two frames.
- **CSS is the clock.** A cycle moves on at the `animationend` of an empty `@keyframes`. There are no timers in the text effects, so pausing the animation stops the whole effect. Each phase has a keyframe name of its own, because CSS does not restart an animation whose name stays the same. A clock lasts at least 1 ms, also with `interval={0}`: an animation of 0 s ends at once even while it is paused, before hydration can hear it. (Click Burst uses a timer to clean up; §6.19 says why.)
- **A changed `speed` or `duration` in mid-flight** makes a CSS loop jump once, because the browser keeps the elapsed time and works out a new place. Particles, Border Beam and Marquee go on without a jump.

**Frame loops** use `useFrame`. Every step is at most .05 s, not only the first after a pause, because a slow frame is as bad as a pause:

```ts
"use client";

import { useEffect, useRef } from "react";

/** The longest step a frame may report, in seconds. A slow frame or a pause never makes an effect jump. */
const LONGEST = 0.05;

/** Calls `callback` with the seconds since the last frame, once per frame, while `running`. */
export function useFrame(callback: (delta: number) => void, running: boolean): void {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });

  useEffect(() => {
    if (!running) return;
    let last: number | undefined;
    const tick = (now: number) => {
      // Asked for first, so that a callback that unmounts the component cancels it.
      frame = requestAnimationFrame(tick);
      const before = last;
      last = now;
      if (before !== undefined) {
        latest.current(Math.min(LONGEST, Math.max(0, (now - before) / 1000)));
      }
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);
}
```

`usePointerFollow` keeps a loop of its own (§4.9).

### 4.6 Reveals: `useReveal`

A reveal that waits for script leaves a server-rendered headline invisible until hydration, and for good if the script fails. So a reveal is a CSS animation that runs from first paint. After hydration, one that is off screen and has not been seen is reset and held, and plays when it scrolls into view. Nobody sees the reset.

```ts
"use client";

import { type RefObject, useCallback, useRef, useState } from "react";
import { useAttach } from "./use-attach.js";

/**
 * - `auto`: as the server sent it. The CSS animation runs from first paint, with no script.
 * - `armed`: off screen and not seen yet. The animation is off and the pieces are held hidden.
 * - `playing`: scrolled into view, so the animation runs again from its start.
 * - `done`: finished. The animation is off, so nothing can restart it.
 */
export type RevealState = "auto" | "armed" | "playing" | "done";

export interface UseRevealOptions {
  /** Arm the reveal again each time the element leaves the screen. Default `false`. */
  replay?: boolean | undefined;
  /** What is being revealed, as a plain value. When it changes, the reveal runs again from its start. */
  subject?: string | number | undefined;
}

/** What a focus ring is drawn round. `-1` is left out: dialogs and `<main>` take focus for their own reasons. */
const control = "a[href],button,summary,[tabindex]:not([tabindex='-1'])";

/**
 * Plays a CSS reveal once, when its element is first seen. Returns the state, for the root's
 * `data-reveal`, and `settle`, which the piece that finishes last calls from `onAnimationEnd`.
 * Keyboard focus on the link or button that holds the element finishes the reveal at once.
 */
export function useReveal(
  ref: RefObject<Element | null>,
  { replay = false, subject }: UseRevealOptions = {},
): [state: RevealState, settle: () => void] {
  const [state, setState] = useState<RevealState>("auto");
  const [shown, setShown] = useState(subject);
  const seen = useRef(false);

  // During render, not in an effect: the new subject is never painted finished first.
  if (!Object.is(subject, shown)) {
    setShown(subject);
    setState((now) => (now === "armed" ? now : "auto"));
  }

  const settle = useCallback(() => {
    setState((now) => (now === "armed" ? now : "done"));
  }, []);

  const attach = useCallback(
    (element: Element) => {
      // It ended before hydration, or never ran (reduced motion): nobody will call settle.
      if (element.getAnimations?.({ subtree: true }).length === 0) settle();

      // Someone tabbing in must see where they are, so even a held reveal shows whole.
      const page = element.ownerDocument;
      const onFocus = () => {
        if (!element.closest(control)?.matches(":focus-visible")) return;
        seen.current = true;
        setState("done");
      };
      page.addEventListener("focusin", onFocus);

      let observer: IntersectionObserver | undefined;
      if (typeof IntersectionObserver !== "undefined" && (replay || !seen.current)) {
        observer = new IntersectionObserver((entries) => {
          const latest = entries[entries.length - 1];
          if (!latest) return;
          if (!latest.isIntersecting) {
            if (replay || !seen.current) {
              // Held, so it has to be seen again, even if `replay` is turned off meanwhile.
              seen.current = false;
              setState("armed");
            }
            return;
          }
          seen.current = true;
          setState((now) => (now === "armed" ? "playing" : now));
          if (!replay) observer?.disconnect();
        });
        observer.observe(element);
      }

      return () => {
        page.removeEventListener("focusin", onFocus);
        observer?.disconnect();
      };
    },
    [replay, settle],
  );
  useAttach(ref, attach);

  return [state, settle];
}
```

The root carries the state as `data-reveal`, and leaves it off for `auto`.

| State | `data-reveal` | What the CSS does |
|---|---|---|
| `auto` | none | The animation runs. This is what the server sends |
| `armed` | `armed` | `animation: none`, and the pieces are hidden |
| `playing` | `playing` | The animation runs from its start |
| `done` | `done` | `animation: none`, pieces as they naturally are |

```
auto ──last piece ends──────────────▶ done
auto ──first seen off screen──▶ armed ──any of it on screen──▶ playing ──last piece ends──▶ done
done ──off screen: never seen, or replay──▶ armed
any  ──keyboard focus on the link or button that holds it──▶ done
any but armed ──new `subject`──▶ auto
```

**What an effect must do**
1. Write keyframes with a start and no end, and `animation-fill-mode: backwards`. The finished piece is then plain CSS, with nothing holding it. Don't add a second "hold" animation: active holds cost 728 ms/s of main thread on 400 letters, against 273.
2. Put every animation rule and every hiding rule inside `@media screen and (prefers-reduced-motion: no-preference)`, with `and (forced-colors: none)` where waiting text is hidden by colour. Outside it there is only the finished content, whatever the state is. Without `screen`, a page printed before it was scrolled would have holes.
3. Hide waiting text as §4.7 says.
4. Call `settle` from `onAnimationEnd` on the piece that ends last.
5. Take `armed` as a new beginning, whatever came before it. It follows `done` with `replay`, and also when a page hydrates after the reveal has ended below the fold.

| | Split Text, Blur Text, Animated List | Typewriter, Count Up, Scramble Text |
|---|---|---|
| Hold after it is seen | .15 s more, in `playing` | None: each has its own lead-in |
| `armed` hides | the visible copy with `visibility: hidden`; list items with `opacity: 0`, because a hidden item could not take focus | the letters, by colour |
| `subject` | Split Text and Blur Text: `text ? 1 : 0`. A text that arrives late plays, a changed one appears at once. Animated List passes none: its items enter one by one | the text or texts, or `from>value`. A new one plays from its start. Scramble Text also keys its copy by the text |

**Why it is built this way**
- **Any pixel starts it.** With a margin such as `-10%`, an element at the very bottom of a page would stay hidden for ever. The .15 s hold gives an ordinary scroll time to bring the element in.
- **`done` turns the animation off.** CSS starts an animation again when its element goes from `display: none` to shown, as in a tab panel. `done` is what makes "once" true there.
- **The `getAnimations()` check** covers a page that hydrates after the reveal has ended. No event will come, so the hook settles itself.
- **Keyboard focus finishes it.** Someone who tabs to a link below the fold would otherwise get a focus ring round an empty box for up to 1.7 s. With it the whole text shows within 14 ms. Only `:focus-visible` counts, so a mouse click cuts nothing short. `tabindex="-1"` is left out, because dialogs and `<main>` take focus by script and their headlines should still play. A focusable scrolling panel does count, so its reveals finish when it is tabbed to.
- **StrictMode:** `seen` changes only on a report or on focus, so the double run can't use it up.
- **Without `IntersectionObserver`** nothing is armed: everything was shown at load.

**What it can't know.** If someone scrolls to a reveal, watches it, and scrolls away before hydration, it is armed and plays once more when they come back.

To play a reveal again on demand, give the component a new `key`. The docs say so in the note "Playing it again" (§7).

### 4.7 Text

**Two copies.** Every effect that cuts, hides or replaces text renders this:

```html
<span data-glowyx-split-text class="glowyx relative [text-decoration:inherit]">
  <span class="glowyx sr-only select-none">Light that moves</span>
  <span data-split-text-copy aria-hidden="true" dir="ltr" class="glowyx [text-decoration:inherit]">…the moving pieces…</span>
  <style>…</style>
</span>
```

- **Assistive tech reads the first copy:** the final string, once. A heading, link or button that holds it is named by that string. Never use `aria-label` on the root: ARIA forbids naming a plain `span` or `div`.
- **The pointer selects the second.** Select all, double-click and triple-click give the text once, spelled right, with its spaces, in all three engines. `select-none` must be on the hidden copy: on the visible one, dragging across the words selects nothing. A double-click may take a single letter in Firefox where letters are boxes of their own, which none here are.
- **`relative` is needed.** `sr-only` is absolutely positioned, and in an unpositioned root it escapes a scrolling panel and makes the page taller, in Firefox at least.
- **Find in page** finds the words. In Chromium the hit is on the hidden copy, so nothing visible is highlighted.
- **Shimmer Text and Gradient Text have one copy,** because their text never changes. Count Up, Typewriter, Scramble Text and Rotating Text keep in-between glyphs in attributes and print them with `content: attr(…)`: they can't be selected and aren't in `textContent`.
- **None is a live region.** A headline that announced each word would never be quiet. The docs say to put a status in `role="status"`.
- **An effect used for part of a word** is read as a word of its own, because the hidden copy is absolutely positioned. Use it on whole words.

**Cutting text: `lib/text-pieces.ts`.** Fixed code-point ranges, all assigned years ago. `Intl.Segmenter` and `\p{…}` follow each engine's Unicode version, so the server and a browser could cut one word differently, and that is a hydration error. On 20,000 random strings Node and all three engines gave the same pieces, and the only cut inside a grapheme was between a space and an accent that has no letter.

```ts
/** What a text effect takes as children. The array is what JSX makes of `Hello {name}`. */
export type TextChildren = string | number | readonly (string | number)[];

export interface Word {
  text: string;
  /** The letters, or the whole word when it must not be cut. */
  letters: string[];
}

export interface TextPieces {
  /**
   * `true` when the words must stay plain inline text: right-to-left scripts, whose order an
   * inline block would break, and scripts without spaces, whose lines break inside a "word".
   */
  inline: boolean;
  /** Words and the whitespace between them, in order. Joined up, they are the text exactly. */
  parts: (string | Word)[];
}

// Fixed ranges, not \p{…} or Intl.Segmenter: those follow each engine's Unicode version, and
// the server and the browser have to agree on every piece. All of these are long assigned.
const marks = "\\u0300-\\u036f\\u0483-\\u0489\\u3099\\u309a\\uff9e\\uff9f";
// Latin, Greek, Cyrillic, punctuation, currency, Hangul, then kana, Han and full-width forms.
const cuttable =
  "!-~\\u00a0-\\u00ac\\u00ae-\\u02ff\\u0370-\\u0482\\u048a-\\u052f\\u1e00-\\u1fff\\u2010-\\u2027\\u202f-\\u205e\\u20a0-\\u20bf\\u2116\\u2122\\uac00-\\ud7a3" +
  "\\u3001-\\u3029\\u3030-\\u3098\\u309b-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fef\\uff01-\\uff9d\\uffa0-\\uffee";
const cuttableWord = new RegExp(`^(?:[${cuttable}][${marks}]*)+$`);
const letter = new RegExp(`[^${marks}][${marks}]*`, "g");
const staysInline =
  /[\u0590-\u08ff\u0e00-\u109f\u1780-\u17ff\u1950-\u19ff\u1a20-\u1aaf\u200e\u200f\u202a-\u202e\u2066-\u2069\u3001-\u3029\u3030-\u30ff\u3400-\u4dbf\u4e00-\u9fff\ua980-\ua9df\uaa00-\uaadf\uf900-\ufaff\ufb1d-\ufdff\ufe70-\ufeff\uff01-\uffee\u{10800}-\u{10fff}\u{1e800}-\u{1efff}\u{20000}-\u{3ffff}]/u;
const space = /([ \t\n\r\f]+)/;
// Lines may break after a hyphen or dash between letters, so the word is cut there too.
const letters = "A-Za-z\\u00c0-\\u024f\\u0370-\\u052f";
const hyphen = new RegExp(`([${letters}][-\\u2010\\u2013\\u2014])(?=[${letters}])`);

export function textOf(children: TextChildren | undefined): string {
  return Array.isArray(children) ? children.join("") : String(children ?? "");
}

export function textPieces(text: string): TextPieces {
  const parts: (string | Word)[] = [];
  text.split(space).forEach((run, i) => {
    if (i % 2 === 1) parts.push(run);
    else {
      // split() with a group returns [before, "x-", between, "y-", after].
      const bits = run.split(hyphen);
      for (let b = 0; b < bits.length; b += 2) {
        const word = `${bits[b]}${bits[b + 1] ?? ""}`;
        if (word)
          parts.push({
            text: word,
            letters: cuttableWord.test(word) ? (word.match(letter) ?? [word]) : [word],
          });
      }
    }
  });
  return { inline: staysInline.test(text), parts };
}

/** Any right-to-left letter. */
export const rightToLeft =
  /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;

/**
 * Letters, or whole words when any of the text runs right to left. For effects whose pieces each carry
 * a positioned mark, which the browser counts as a neutral character: between digits it would reverse
 * a number.
 */
export function cutInOrder(text: string): { ltr: boolean; pieces: string[] } {
  const ltr = !rightToLeft.test(text);
  const pieces = textPieces(text).parts.flatMap((part) =>
    typeof part === "string" ? [part] : ltr ? part.letters : [part.text],
  );
  return { ltr, pieces };
}
```

| Text | Pieces |
|---|---|
| Latin, Greek, Cyrillic, Korean | Letters, each with its accents |
| Punctuation | Stays in its word: `(really):` can't lose its colon to the next line |
| `state-of-the-art` | `state-`, `of-`, `the-`, `art`, so lines break after the hyphens as usual |
| `10 km` with a no-break space | One word |
| Emoji, Hindi, Arabic, Hebrew, Thai, and anything not listed | The run between spaces stays whole |
| Japanese and Chinese | Letters, as plain inline text, so the browser's own line breaking holds |
| Spaces and line breaks | Kept exactly as written, as text between the words |

**Right to left.**

| Effect | What it does |
|---|---|
| Split Text, Blur Text | When `inline` is `true`, words are plain inline spans in the browser's own order. They light up and come into focus but don't rise, because an inline span ignores `transform`. Otherwise each word is `inline-block` and the visible copy has `dir="ltr"`: without it, an English headline on a right-to-left page came out with its words reversed |
| Typewriter, Scramble Text | `cutInOrder`: word by word as soon as any of the text is right to left. Each piece carries a positioned mark, and a positioned box counts as a neutral character when the browser orders mixed text. Between digits it turned "12,480.50" into "05.084,21" |
| Count Up | The digits sit in one left-to-right run; sign and currency stay where the language puts them |
| Shimmer Text, Rotating Text | The light crosses from right to left |

**Boxes and lines**
- `inline-block` belongs to a whole word, with `max-w-full`, never to a letter: letters would lose kerning and break across lines. `indent-0` on each word stops a parent's `text-indent` from repeating.
- The structure never changes at the end of an effect. Swapping in plain text would move the words in WebKit, which drops kerning between spans.
- `[text-decoration:inherit]` runs from the root to the words, because an underline doesn't reach into an `inline-block`. The link must be the direct parent or carry the class itself.
- The browser's own focus outline round an *inline* link follows each word's box. `inline-block` on the link gives one rectangle. Our `ring-*` classes are shadows and don't have the problem.
- **Space is reserved from the start.** Letters still to come are in the flow; Typewriter and Rotating Text with several texts reserve the widest and tallest. Nothing outside an effect moves while it runs.
- A strip of glyphs moves with `transform` only, inside a window that clips it above and below. With `transform` and `clip-path` together, Chromium ran one on the compositor and one on the main thread, and glyphs sat a row out.

**Hiding text that waits.** Never `opacity: 0`: Chromium then counts a headline for Largest Contentful Paint only when it has finished, or never.

| | How | Why |
|---|---|---|
| Split Text, Blur Text, Animated List | `opacity: .003` | A line drawn under a word keeps its own colour, so only opacity hides it. `.01` was a visible ghost |
| Typewriter, Count Up, Scramble Text | `color: color-mix(in srgb, currentColor .2%, transparent)` | The letters carry marks that must stay visible. At .1% Firefox stops counting the text; at 1% there is a ghost |

Both are under one level of 255 from the page in Chromium, one or two in the others, and count at first paint in Chromium and Firefox. One result is accepted: under a link, the line below letters that Typewriter, Count Up or Scramble Text has yet to show is there from the start.

**Contrast**
- **Text that stays coloured or loops keeps 4.5:1 at its worst moment,** on `background`, `card` and `muted`, in both modes.
- **A letter that arrives once is judged by its end state.** Neither WCAG nor its Understanding pages say anything about text in mid-animation, so this is our rule. It covers the raw coral of Split Text (.2 s a letter), of the left fringe of a word that Blur Text brings into focus, of Typewriter's newest letters (82 ms each) and of Scramble Text's marks.
- A caller's own colours are the caller's to check, and the docs say so.

Worst contrast at any moment, for the default colours:

| | `background` | `card` | `muted` |
|---|---|---|---|
| Cobalt cooling to `foreground` or `muted-foreground`, light | 5.14 | 5.29 | 4.64 |
| The same, dark | 7.83 | 7.35 | 6.00 |
| Shimmer Text over a whole cycle, light | 5.07 | 5.21 | 4.57 |
| The same, dark | 7.82 | 7.33 | 6.01 |
| Raw coral, light: caret, beam, marks and new letters only | 2.82 | 2.90 | 2.54 |
| Raw coral, dark | 8.32 | 7.81 | 6.37 |

### 4.8 Colour: `lib/glow.ts`

```ts
/** The theme's lights: cobalt, coral, sun. The fallbacks are the light-mode values, for themes without our tokens. */
export const cobalt = "var(--glow-1, oklch(0.58 0.22 265))";
export const coral = "var(--glow-2, oklch(0.7 0.19 30))";
export const sun = "var(--glow-3, oklch(0.87 0.16 95))";

/**
 * A light for words that people read while it shines: some of the text colour is mixed in. At 90%
 * cobalt keeps 4.5:1 on `background`, `card` and `muted` in both modes; coral needs 70% or less.
 */
export function deepen(light: string, percent: number): string {
  return `color-mix(in oklab, ${light} ${percent}%, var(--foreground, oklch(0.18 0.02 265)))`;
}

/**
 * As many colours as an effect needs, from what the caller gave: the last one repeats when there are
 * too few, extra ones are ignored, and none at all means the defaults.
 */
export function pickColors(
  colors: readonly string[] | undefined,
  defaults: readonly string[],
): string[] {
  const given = colors?.length ? colors : defaults;
  return defaults.map((_, i) => given[Math.min(i, given.length - 1)] as string);
}
```

- **`colors` is `readonly string[]` everywhere,** so a palette declared `as const` compiles. Any CSS colour works, `var()` included.
- **Where the number of lights is fixed,** `pickColors` applies: a missing colour repeats the last one given, extra ones are ignored, an empty array means the defaults.
- **Border Beam, Click Burst and Gradient Text take any number.** Empty means the defaults there too.

| Number of lights | Effects |
|---|---|
| 1, as `color` | Animated List, Count Up, Magnetic, Dock |
| 2 | Split Text, Blur Text, Typewriter, Scramble Text, Shimmer Text, Rotating Text |
| 3 | Aurora, Particles, Grid Pattern, Waves, Beams, Tilt Card, Spotlight Card |
| any | Border Beam, Click Burst, Gradient Text |

**The order of the lights**
- **Across a space: cobalt at the front, then coral, then sun, then nothing.**
- **In text: coral at the front, then cobalt, then ink.** Coral next to ink goes brown, so cobalt comes between. Coral never blends into cobalt, because between them lies a mauve: a letter is coral and then, in one step or in 24 ms, cobalt. Shimmer Text is the exception, with both at once over .6em, and lists its colours from the body of the light to its front edge. Blur Text shows the two side by side.
- **Cobalt in text is always `deepen(cobalt, 90)`,** in letters that arrive once as well. Raw cobalt is 4.37:1 on the light background, just too little. At 70% it is navy and hard to tell from ink. Coral that loops needs `deepen(coral, 70)`, and Shimmer Text's 68: there the two colours blend into each other, and between them the blend is lighter than either. At 70 it falls to 4.49:1 on `muted` in light mode.
- **In dark mode, sun over a broad area is a hint** (5%). At 14% over near-black it is olive.
- Magnetic is coral alone, to show against our cobalt button. Dock is cobalt alone, because its lamp marks a place.

**Strengths differ by mode:** a cobalt that is quiet on white is too dark on black, and sun is the reverse. A `dark:` class can't say so: it follows whatever the app's own Tailwind follows, which may be the system setting while our tokens follow a class. So one token does. `--glow-dark` is `0` in the light block of `tokens.css` and `1` in the dark one, and a strength is one whole class that reads it:

```
opacity-[calc(0.26_+_0.1_*_var(--glow-dark,0))]                          26%, in dark mode 36%
[--glowyx-beams-mix-3:calc(36%_-_31%_*_var(--glow-dark,0))]              36%, in dark mode 5%
```

- A caller's `opacity-30` then replaces ours in both modes. A `dark:` partner of ours would have survived it.
- In a theme without the token the strengths are those of light mode.
- The registry brings the token along: `cssVarsFor` in `scripts/registry/lib.ts` learns its name beside `overlay` and `popup-shadow`.

**A canvas can't read `var()`.** Particles puts each colour on a hidden element and reads `getComputedStyle(el).color`, and looks again when the theme may have changed (§6.9).

### 4.9 Pointer: `usePointerFollow`

**There is a lamp where the pointer is.** Magnetic leans towards it. Tilt Card and Spotlight Card are paper, and it shines through. Dock's icons grow in its light. Everything is still, and costs nothing, until it comes near. Two rules follow:

- **What is under the pointer stays under it.** Things move towards the pointer, or away from it on both sides at once. A click lands on what the person aimed at.
- **Everything shown is `presence × f(position)`.** `position` is where the light is. `presence` runs from 0 to 1. Letting go is `presence` returning to 0.

```ts
export interface PointerFrame {
  /** Where the light is, in px from the top left corner of the element's border box. */
  x: number;
  y: number;
  /** 0 at rest, 1 while followed. With `damping` below 1 it overshoots both ends a little. */
  presence: number;
  /** The element's box in the viewport. A new object each time it is measured. */
  box: { left: number; top: number; width: number; height: number };
}

/**
 * Elements that share one light. Each entry says how far a viewport point is from that element at
 * rest: 0 inside it, `Infinity` beyond its reach.
 */
export type PointerRivals = Map<Element, (x: number, y: number) => number>;

export interface PointerFollowOptions {
  /** How far outside the element following begins, in px. Default `0`. */
  reach?: number | undefined;
  /** Damping ratio of `presence`: 1 settles without overshoot, less springs past. Default `1`. */
  damping?: number | undefined;
  /** Use the pointer's position as it is, without a spring. Default `false`. */
  direct?: boolean | undefined;
  /** Also follow the element inside that has visible keyboard focus. Default `false`. */
  focus?: boolean | undefined;
  /** Only the nearest of the elements that share this map follows. Keep it at module level. */
  rivals?: PointerRivals | undefined;
  /** Asked on every move that is near enough. `"hold"` ignores the move, `"release"` lets go. */
  answer?: ((event: PointerEvent) => "follow" | "hold" | "release") | undefined;
}
```

`apply` writes custom properties and data attributes straight to elements. React does not render while the pointer moves, and leaves alone what it did not set.

1. **Reduced motion.** The hook calls `useReducedMotion()` itself. When it is `true` it attaches nothing.
2. **`data-following`.** While attached, the root carries it. Each effect's CSS has a plain `:hover` version under `:not([data-following])`. That one rule covers reduced motion, no script and the time before hydration. If a mouse is resting on the element when the page hydrates, its light goes out until the mouse next moves: until then nobody can say where it is. Keyboard focus is found at once.
3. **Listeners.**
   - `reach > 0`: one passive `pointermove` on `window`.
   - `reach` is 0: `pointerenter` and a passive `pointermove` on the element, the second for a pointer that was there before the hook. Following adds a passive `pointermove` on `window` and takes it off when the pointer goes. At rest only moves over the element itself are heard.
   - Always: `pointerout` on `document`, where a null `relatedTarget` means the pointer left the window; `resize` on `window`; and a passive, capturing `scroll` on `window`, which also hears scrolling panels.
   - `focus: true`: `focusin` and `focusout` on the element.
4. **Touch.** Events with `pointerType === "touch"` are ignored. Mouse and pen count.
5. **Is it still here?** Yes, if the pointer is inside the element's resting box plus `reach`, or over anything inside the element. The browser's hit test alone is not enough: WebKit let go of a tilted edge, and the card let go and grabbed again every 200 ms.
6. **Rivals.** Elements that share a `rivals` map share one light. Each adds a function that gives a point's distance from its own box. On a move, an element lets go if another is nearer. In a tie, the one that has the light keeps it. No box is read for this.
7. **Measuring.** One `getBoundingClientRect()` when following starts. A scroll or resize marks the box stale, and the next frame reads it once. If step 5 then says that the pointer is no longer here, the element lets go: no `pointermove` follows a scroll, so a card scrolled out from under a still mouse would stay lit. With `reach`, moves out of range re-read a box older than 250 ms, so the field is right after the page has shifted: at most four reads a second for each element, and only while the mouse moves.
8. **Source.** The last input wins, pointer or focus. If the pointer leaves while something inside has visible focus, the light goes to it. A text field has visible focus after a click too, so the light glides to it and stays until the mouse moves. That is meant: it is where the typing goes.
9. **Focus position.** It adds up `offsetLeft` and `offsetTop` to the root, because offsets leave transforms out. With `getBoundingClientRect()` the Dock chased its own growing icon.
10. **Starting.** If `presence` is under .05, the position jumps to the pointer. The light never flies in from its last place.
11. **Stopping.** The loop ends when the position is within .1 px of its target and slower than 2 px/s, and `presence` within .002 and slower than .02/s. It snaps to the target, calls `apply` once more and asks for no more frames.

**Lifetime.** `useAttach` puts the listeners on, through a `useCallback` that depends on `reach`, `damping`, `direct`, `focus`, `rivals` and the reduced-motion value. `apply` and `answer` live in refs refreshed after each render, so a changed prop is used on the next frame and nothing re-attaches. Clean-up removes every listener, cancels the frame, calls `apply` once with `presence: 0` if it had measured, and removes `data-following`. At unmount React has already emptied the refs, so `apply` writes through `ref.current?.`

**Why not `useFrame`:** its `running` is React state, so each pass of the pointer would render the component twice. The hook clamps every step to .05 s in the same way, and takes 1/60 s for the first frame after a stop.

**The spring** is stepped at 1/240 s or finer, so it moves the same at 60 and 144 Hz:

```ts
interface Spring {
  x: number;
  v: number;
}

/** One damped spring. Steps of at most 1/240 s, so it moves the same at 60 Hz and 144 Hz. */
function step(s: Spring, target: number, rate: number, damping: number, dt: number): void {
  const n = Math.max(1, Math.ceil(dt * 240));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (rate * rate * (target - s.x) - 2 * damping * rate * s.v) * h;
    s.x += s.v * h;
  }
}
```

| What | `rate` | `damping` | Within 5% | At rest | Overshoot |
|---|---|---|---|---|---|
| Position | 26 | 1 | 188 ms | 392 ms | none |
| Presence, arriving (Spotlight Card, Dock) | 20 | 1 | 242 ms | 483 ms | none |
| Presence, leaving (Spotlight Card, Dock) | 16 | 1 | 304 ms | 579 ms | none |
| Presence, Tilt Card, in / out | 20 / 16 | .55 | 117 / 150 ms | 537 / 667 ms | 12% |
| Presence, Magnetic, in / out | 20 / 16 | .45 | 108 / 133 ms | 671 / 833 ms | 20% |

"Within 5%" for the springy rows is the first time it gets there. A spring keeps its speed when its target moves, and a pointer moves its target at least 60 times a second; a CSS transition would start its curve again each time. Objects bounce, light doesn't. The springs are not props.

**The hook in full,** without its imports:

```ts
/**
 * Follows a mouse or pen over (or near) an element and calls `apply` once a frame until it has
 * settled. `apply` writes custom properties itself, so nothing renders while the pointer moves.
 * Attaches nothing under reduced motion; `data-following` marks the element while it does.
 */
export function usePointerFollow(
  ref: RefObject<HTMLElement | null>,
  apply: (frame: PointerFrame) => void,
  {
    reach = 0,
    damping = 1,
    direct = false,
    focus = false,
    rivals,
    answer,
  }: PointerFollowOptions = {},
): void {
  const reduced = useReducedMotion();
  const latest = useRef({ apply, answer });
  useEffect(() => {
    latest.current = { apply, answer };
  });

  const attach = useCallback(
    (el: HTMLElement) => {
      if (reduced) return undefined;

      const x: Spring = { x: 0, v: 0 };
      const y: Spring = { x: 0, v: 0 };
      const p: Spring = { x: 0, v: 0 };
      let tx = 0; // Where the light should be, and whether it should show.
      let ty = 0;
      let tp = 0;
      let cx = 0; // The pointer, in viewport pixels.
      let cy = 0;
      let source: "pointer" | "focus" = "pointer";
      let gliding = false;
      let box: PointerFrame["box"] | undefined;
      let readAt = 0;
      let dirty = true;
      let frame = 0;
      let last = 0;

      const measure = () => {
        const r = el.getBoundingClientRect();
        readAt = performance.now();
        dirty = false;
        box = { left: r.left, top: r.top, width: r.width, height: r.height };
        return box;
      };
      /** How far a viewport point is from the box at rest: 0 inside it, Infinity beyond its reach. */
      const gap = (px: number, py: number) => {
        if (!box?.width) return Infinity;
        const dx = Math.max(box.left - px, 0, px - box.left - box.width);
        const dy = Math.max(box.top - py, 0, py - box.top - box.height);
        return dx > reach || dy > reach ? Infinity : Math.hypot(dx, dy);
      };
      const holds = (target: EventTarget | null | undefined) =>
        target instanceof Node && el.contains(target);
      /** Another element that shares the light is nearer. In a tie, the one that has it keeps it. */
      const beaten = (own: number) => {
        for (const [other, its] of rivals ?? []) {
          const far = other === el ? Infinity : its(cx, cy);
          if (far < own || (far === own && far < Infinity && !tp)) return true;
        }
        return false;
      };
      const focused = (): HTMLElement | undefined => {
        const target = focus ? document.activeElement : null;
        return target instanceof HTMLElement &&
          el.contains(target) &&
          target.matches(":focus-visible")
          ? target
          : undefined;
      };
      /** Turns the pointer or the focused element into a target inside the box. */
      const locate = (from: PointerFrame["box"]) => {
        if (source === "pointer") {
          tx = cx - from.left;
          ty = cy - from.top;
          return;
        }
        const target = focused();
        if (!target) return;
        // Offsets leave transforms out, so an effect that moves the target can't chase itself.
        tx = target.offsetWidth / 2;
        ty = target.offsetHeight / 2;
        if (target === el) return;
        tx += el.clientLeft;
        ty += el.clientTop;
        for (
          let n: Element | null = target;
          n instanceof HTMLElement && n !== el;
          n = n.offsetParent
        ) {
          tx += n.offsetLeft;
          ty += n.offsetTop;
        }
      };
      const tick = (now: number) => {
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
        last = now;
        let current = box;
        if (dirty || !current) {
          current = measure();
          // Scrolled out from under a still pointer: no pointermove will say so.
          const left = tp && source === "pointer" && gap(cx, cy) === Infinity;
          if (left && !holds(document.elementFromPoint?.(cx, cy))) drop();
          else locate(current);
        }
        if (gliding) {
          step(x, tx, 26, 1, dt);
          step(y, ty, 26, 1, dt);
        } else {
          x.x = tx;
          y.x = ty;
          x.v = y.v = 0;
        }
        step(p, tp, tp ? 20 : 16, damping, dt);
        const still =
          Math.abs(x.x - tx) < 0.1 &&
          Math.abs(y.x - ty) < 0.1 &&
          Math.abs(x.v) + Math.abs(y.v) < 2 &&
          Math.abs(p.x - tp) < 0.002 &&
          Math.abs(p.v) < 0.02;
        if (still) {
          x.x = tx;
          y.x = ty;
          p.x = tp;
          x.v = y.v = p.v = 0;
        }
        latest.current.apply({ x: x.x, y: y.x, presence: p.x, box: current });
        frame = still ? 0 : requestAnimationFrame(tick);
      };
      const wake = () => {
        if (frame) return;
        last = 0;
        frame = requestAnimationFrame(tick);
      };
      const aim = (from: PointerFrame["box"], glide: boolean) => {
        // Nothing showing yet: begin at the target, so the light never flies in from its last place.
        const fresh = tp === 0 && p.x < 0.05;
        locate(from);
        tp = 1;
        gliding = glide && !fresh;
        if (fresh) {
          x.x = tx;
          y.x = ty;
          x.v = y.v = 0;
        }
        wake();
      };
      const toFocus = () => {
        if (!focused()) return false;
        source = "focus";
        aim(measure(), true);
        return true;
      };
      const release = () => {
        if (!tp) return;
        tp = 0;
        wake();
      };

      const move = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        let current = box;
        const arriving = event.type === "pointerenter" || performance.now() - readAt > 250;
        if (dirty || !current || (tp === 0 && arriving)) current = measure();
        cx = event.clientX;
        cy = event.clientY;
        const own = gap(cx, cy);
        // The box at rest decides, not the browser's hit test alone: an edge that tilts away from
        // under the pointer is not a leave.
        const here = own < Infinity || holds(event.target);
        const reply =
          here && !beaten(own) ? (latest.current.answer?.(event) ?? "follow") : "release";
        if (reply === "hold") return;
        if (reply === "release") {
          drop();
          return;
        }
        source = "pointer";
        aim(current, !direct);
        // Adding the same listener again changes nothing.
        if (!reach) window.addEventListener("pointermove", move, { passive: true });
      };
      // No pointerenter comes for a pointer that was already inside, so a move there starts it too.
      const start = (event: PointerEvent) => {
        if (!tp || source === "focus") move(event);
      };
      /** The pointer is gone. The light goes out, or to what has the focus. */
      const drop = () => {
        if (!reach) window.removeEventListener("pointermove", move);
        if (source === "pointer" && !toFocus()) release();
      };
      const out = (event: PointerEvent) => {
        // No related target: the pointer left the window.
        if (!event.relatedTarget && event.pointerType !== "touch") drop();
      };
      const focusOut = (event: FocusEvent) => {
        if (source === "focus" && !holds(event.relatedTarget)) release();
      };
      const stale = () => {
        dirty = true;
        if (tp) wake();
      };

      rivals?.set(el, gap);
      if (reach) window.addEventListener("pointermove", move, { passive: true });
      else {
        el.addEventListener("pointerenter", move);
        el.addEventListener("pointermove", start, { passive: true });
      }
      document.addEventListener("pointerout", out);
      if (focus) {
        el.addEventListener("focusin", toFocus);
        el.addEventListener("focusout", focusOut);
      }
      window.addEventListener("scroll", stale, { passive: true, capture: true });
      window.addEventListener("resize", stale);
      el.setAttribute("data-following", "");
      if (focus) toFocus(); // Something inside may have had the focus before this ran.

      return () => {
        window.removeEventListener("pointermove", move);
        el.removeEventListener("pointerenter", move);
        el.removeEventListener("pointermove", start);
        document.removeEventListener("pointerout", out);
        el.removeEventListener("focusin", toFocus);
        el.removeEventListener("focusout", focusOut);
        window.removeEventListener("scroll", stale, { capture: true });
        window.removeEventListener("resize", stale);
        rivals?.delete(el);
        cancelAnimationFrame(frame);
        if (box) latest.current.apply({ x: tx, y: ty, presence: 0, box });
        el.removeAttribute("data-following");
      };
    },
    [reach, damping, direct, focus, rivals, reduced],
  );
  useAttach(ref, attach);
}
```

### 4.10 Backgrounds

**The contract,** for Aurora, Particles, Grid Pattern, Waves and Beams:

- Root: a `div` with `aria-hidden="true"`, no `children` prop, and `glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] forced-colors:hidden print:hidden`. Without `rounded-[inherit]`, Chromium lets the light past a rounded parent's corners.
- It goes first inside its parent, which needs `position: relative; isolation: isolate; overflow: hidden`. The usage snippet of all five pages sets the three in `style`, as Aurora's does, because a class such as `isolate` does nothing on the reader's own element unless they use Tailwind. Each page has Aurora's note "The parent it fills", with its own name in it, and each component's doc comment says the same.
- Nothing to announce, no Tab stop, clicks pass through.
- Not mirrored in right-to-left pages: the light has no reading direction.
- Each effect writes these lines out itself. There is no shared shell, so a copied file stands alone.

**The light has a front, and cools behind it.** Aurora is the one with no front.

| Effect | What the light does | Its front |
|---|---|---|
| Beams | hangs above the section and swings | the razor edge of each beam |
| Waves | lies along a swell; colour arrives with nearness | the crest |
| Grid Pattern | passes behind a perforated sheet | the line where dots switch on |
| Particles | crosses a room of dust | the pool of light; each speck cools after it has passed |

Don't stack two in one section: their contrast budgets add up. The docs say so.

**How strong the light may be.** WCAG's technique G18 looks at the pixels next to a letter, so an average over a patch proves nothing: it hides a dot that touches a letter. Two rules, met by the defaults in both modes:

1. **Broad light** (Aurora, Beams, Waves, and the pool of light in Particles): `muted-foreground` keeps 4.5:1 on every pixel of the section.
2. **Small marks** (dots, lines, specks): at full strength they are for behind large type and cards. `foreground` keeps 3:1 on every pixel, WCAG's figure for large text. Body text does not keep 4.5:1 where a mark touches it.

**`quiet`, on by default in Grid Pattern and Particles,** closes that gap. It is a mask, `radial-gradient(32rem 15rem,#0000004d 70%,#000)`: the marks are at 30% inside an ellipse of about 720 × 340 px in the middle of the section, and at full strength outside 1024 × 480 px. There `muted-foreground` keeps 4.5:1 next to every letter. It suits a centred block up to about 680 px wide and 250 px tall.

- **For text anywhere else:** put it on a card, or give the background `opacity-30`. The docs must not suggest `opacity-60`: there muted text falls to 3.2:1, and even at 35% it can fall below 4.5:1 in light mode.
- **A class that a page suggests on an effect,** such as `opacity-30`, needs Tailwind in the reader's app. Beside each one the docs add: "Without Tailwind, set it in `style`."
- **`quiet` is a prop and not a class in the examples** because people with the prebuilt stylesheet have no Tailwind to make a mask with, and because in Particles the specks must fade while the light stays.

Next to the letters, the worst of many moments between 0 and 26 s or longer, text boxes grown by 2 px, `quiet` on:

| | Size | Light: heading / muted | Dark: heading / muted |
|---|---|---|---|
| Grid Pattern | 960 × 480 | 12.99 / **4.70** | 12.27 / **5.62** |
| Grid Pattern | 320 × 560 | 12.99 / **4.71** | 12.31 / **5.62** |
| Grid Pattern, two-line heading and text | 1440 × 800 | 11.42 / **4.70** | 10.06 / **5.62** |
| Particles, out to 60 s | 960 × 480 | 12.50 / **4.52** | 10.76 / **4.86** |
| Particles, out to 60 s | 320 × 560 | 12.27 / **4.62** | 10.89 / **5.08** |
| Particles, two-line heading and text, 60 s | 1440 × 800 | 11.42 / **4.56** | 9.67 / **4.91** |

Anywhere in the section, the worst pixel:

| | Light: `foreground` / `muted-foreground` | Dark: `foreground` / `muted-foreground` |
|---|---|---|
| Beams | 12.98 / **4.70** | 10.07 / **4.60** |
| Waves | 13.07 / **4.73** | 10.51 / **4.80** |
| Grid Pattern, `quiet={false}` | **5.27** / 1.91 | **3.47** / 1.58 |
| Particles, `quiet={false}`, out to 60 s | **4.75** / 1.72 | **3.26** / 1.49 |
| Grid Pattern at `opacity-30` | 13.01 / **4.71** | 12.43 / **5.67** |
| Particles at `opacity-30` | 12.73 / **4.61** | 12.15 / **5.55** |

All of this is for the default colours on `background`. Custom colours, or a coloured container, need their own check, and the docs say so. There is no `intensity` prop on a background: an opacity on the root does that.

**The still picture** (server, no script, reduced motion) is exactly the first frame of the animation in the three CSS effects, so hydration shows no jump. Particles draws its own (§6.9).

**Cost** on a quiet page and the slowed CPU, in main-thread milliseconds a second: Aurora 1.2, Beams 1.4, Waves 1.1, Grid Pattern .9, Particles 242. The three CSS effects do no layout and no style recalculation. On a page that already runs script every frame, their animations are updated on the main thread and cost 128 to 208, where Aurora costs 70 to 82.

### 4.11 Browser floor and fallbacks

Chrome 111, Safari 16.4, Firefox 128. Support below comes from published compatibility data; the floor versions themselves were not run.

| Not at the floor | What we do |
|---|---|
| Unprefixed `mask` and `mask-composite` (Chrome 120) | Write the `-webkit-` form first, then the plain one. For a ring: `-webkit-mask-composite: xor`, then `mask-composite: exclude`. Nothing adds prefixes to our `<style>` |
| `offset-path` other than `path()` (Chrome 116, Safari 18) | Not used. Border Beam moves along keyframes it measures |
| `@property` in our `<style>` | Can't ship under React 18. Beams rotates a child instead of an angle |
| `linear()` easing (Chrome 113, Safari 17.2) | Not used. A declaration that holds an unknown easing is dropped whole |
| `animation-composition` in CSS (Chrome 112) | Not used. Animated List uses `composite: "add"` in script |
| `text-wrap: balance`, `@starting-style`, `sibling-index()`, `round()`, `view()`, `@media (scripting)` | Not used. An index travels in a custom property |
| `user-select` without a prefix (Safari) | `select-none`, which writes both |
| Canvas `ctx.filter` (Safari) | Particles draws ready-made halo images |
| `Element.checkVisibility()` (Safari 17.4) | Not used |

At the floor and used: container query units, `:has()`, `:is()`, `color-mix()`, `oklch()`, the `translate`, `scale` and `rotate` properties, `overflow: clip`, `inert`.

- **`inert`:** only the string `"inert"` for on and `undefined` for off works in React 18 and 19 alike. Its types differ, so the key sits in a `Record<string, unknown>`.
- **Off the main thread in Chromium:** `transform` and `opacity`, and only when the same keyframes animate nothing else. `filter: blur()`, `clip-path`, masks, `background-position` and custom properties run on the main thread.
- **`transform` does nothing on a plain inline `span`.** Moving pieces are `inline-block`.
- **A missing API leaves the still form:** no `IntersectionObserver`, `ResizeObserver`, `Element.animate` or 2D context means no error and a finished picture. Test that `animate` and `getAnimations` are functions before calling them.
- **Fringes.** Where a gradient fades to nothing over a wide area, it ends in 1% of its own colour. Firefox can draw a grey edge towards plain `transparent`.

### 4.12 Without motion, script, view or colour

| | Reveals, Count Up, Scramble Text, one-text Typewriter | Text cycles | Backgrounds, Border Beam | Pointer effects | Marquee | Click Burst |
|---|---|---|---|---|---|---|
| **Reduced motion** | The finished content from first paint | The first text or word, still. With `loop={false}` the last | A finished still | No movement. Hover still lights | Wraps, every item once | No burst |
| **No script** | Plays at load | Typewriter types its first text. Rotating Text shows its first word. Shimmer Text rests in its muted colour. Gradient Text is a still gradient | The same still | As reduced motion | A row to scroll by hand | A plain button |
| **Off screen, hidden tab** | Held until seen, once started it finishes | Freezes | Freezes | Nothing to do | Freezes | Ends by itself |
| **Forced colours** | Final text in system colours. Split Text, Blur Text and Animated List still fade in | Typewriter shows one whole text. Rotating Text goes on without its beam. The gradients become plain text | Hidden | The light is hidden, movement stays | Moves, without its fade | Hidden |
| **Print** | The finished content | A cycle that hasn't moved on: as reduced motion. One that has prints the text or word it is on, whole, and with `loop={false}` the last one. Gradient Text prints as plain text in the colour around it (§5.2), Shimmer Text in its own muted colour | Hidden | At rest | As on screen | Nothing |

- Reduced motion is a media query wherever the effect is CSS, so it holds before hydration. Script asks `useReducedMotion`.
- Reduced motion removes blur as well. WCAG 2.3.3 doesn't count blurring, colour or opacity as motion, so that is our own choice: a page that sharpens is not still. Changes of colour and opacity may stay.
- **Print** needs a rule only where script has moved something or a background shows. Each pointer effect has one under `@media print` that puts its pieces at rest. No effect sets `print-color-adjust`: a gradient that is clipped to letters prints a thin line at the edge of its box in Chromium, and everything else we paint is decoration.
- **Typewriter stands still in forced colours while Rotating Text goes on.** Typewriter hides letters by colour, which forced colours would show; Rotating Text hides them by moving them. Both show whole words, so the difference is accepted.
- **Hover styles** sit in `@media (hover: hover)`, so nothing sticks after a tap.

### 4.13 The prebuilt stylesheet

Pages without Tailwind load `glowyx-ui/styles.css`. It holds every class our components use, in no cascade layer, and no base styles for the page.

- **It reaches our own elements only.** Each class is limited by `:where([data-slot],.glowyx)`, so a class on an element without either mark does nothing (§4.2). The `:where()` adds no specificity.
- **It scans `components/` and `lib/`, not `hooks/`.** A class name in a hook would be missing, so hooks hold none.
- **It leaves out words that are more often a word than a class,** listed in `build.css`: `hidden`, `inline`, `blur`, `filter`, `ring`, `shadow`, `shrink`, `table`, `transform`, `transition` and a few more. An effect uses none of them bare: `[display:none]` does what `hidden` would. With a variant in front, as in `print:hidden`, they work. `scripts/package/build-css.test.ts` finds the ones that slip in.
- **Its small reset covers elements with `data-slot` only.** The effects have none, except the two cards. So an element that has both a size and padding, or that the browser gives a margin, border or font, says so itself: Dock, Marquee's root and groups, Border Beam's ring, Tilt Card's paper and Rotating Text's padded pieces carry `box-border` or `box-sizing:border-box`, and DockItem `m-0`, `border-0`, `bg-transparent` and `[font:inherit]`.
- The callers' own markup, such as the `<li>`s they put into an Animated List, looks as their page makes it. A Tailwind class on it does nothing without Tailwind.
- §4.2's rule about specificity is what makes the effects look the same on both routes. The browser checks load every effect with the prebuilt stylesheet, once with no base styles and once under an ordinary reset (§8.3).

### 4.14 Meeting WCAG 2.2.2 and 2.3.1 on a page

**2.2.2 Pause, Stop, Hide (level A).** Movement that starts by itself, lasts more than five seconds and sits beside other content needs a way to stop it. How we read it:

- **Decoration counts.** Every continuous effect is covered.
- **So does a loop that starts on hover or on scroll,** because the person did not ask for it. A click does.
- **Stopping on hover or focus is not a way to stop it.** Marquee's glide is a comfort, not the control.
- **Text that changes by itself has no five-second allowance.** W3C's explanation of the criterion says so in as many words. Rotating Text, and Typewriter with several texts, always need a button, with `loop={false}` too.
- **Reduced motion alone is not enough.** Whether it could be is disputed, and most people who are distracted have not set it.
- **What plays once needs nothing** as long as it ends within five seconds. All of them do at the defaults. The docs say to keep it so when raising `duration` or `delay`, in the note "Playing it again" (§7).

**An effect can't meet this alone; the page does, with one button.** One state, one button, near what moves, and the same `paused` on every loop:

```tsx
"use client";

import { Aurora, Button, GradientText } from "glowyx-ui";
import { useState } from "react";

export function Hero() {
  const [paused, setPaused] = useState(false);

  return (
    <section style={{ position: "relative", isolation: "isolate", overflow: "hidden" }}>
      <Aurora paused={paused} />
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
      <h1>
        Build something <GradientText paused={paused}>brilliant</GradientText>
      </h1>
    </section>
  );
}
```

- **The words change, and there is no `aria-pressed`.** Changing both would say "Resume motion, pressed". 0.1.0's home page and examples use the same two phrases, and so does everything new.
- **Hidden under reduced motion,** when nothing moves. The class needs Tailwind. Without it, leave the button out while `useReducedMotion()` is `true`.
- **Several buttons also pass,** but one for the page is kinder, and it is what W3C recommends.

**2.3.1 Three Flashes (level A).** Content may not flash more than three times in a second, unless the flashing area stays under 21,824 px².

| Effect | Why it passes |
|---|---|
| Scramble Text | A letter flashes twice at most, at any size |
| Count Up | By area, up to type of about 140 px |
| Click Burst | By area: `distance` is held to 75 px, and six bursts at most are alive |
| Backgrounds | Nothing changes brightness faster than the light moves |

## 5. What Aurora and Gradient Text gain

0.1.0 has both, with `speed`, `duration` and `paused` as described here, with the whole slug in every attribute, custom property and keyframe, and with a pause button in every example. So nothing changes its name. What is left follows. Everything not named stays: Aurora's three layers, their paths, their opacity of .35, which keeps muted text on them at 4.5:1 (§4.10), and their cycles of 20, 27 and 34 s, and Gradient Text's room at the sides for slanted letters.

### 5.1 Aurora

| 0.1.0 | Becomes | Why |
|---|---|---|
| `colors?: readonly [string, string, string]` | `colors?: readonly string[]`, through `pickColors(colors, [cobalt, coral, sun])` | One rule for `colors` (§4.8). A plain array compiles, and one or two colours are enough |
| its own state for the last speed above 0 | `useSpeed(speed, paused)` | One copy, and an infinite `speed` counts as 1 |
| `useInView` and `usePageVisible` | `useRunning`, `pausedValue` | One copy, and `"asked"` for `paused` and for a `speed` of 0 or less (§4.5) |
| `blur` used as it comes | `within(blur, 0, 400, 80)` | §4.1 |
| shown in forced colours, and in print where the browser prints backgrounds | `forced-colors:hidden print:hidden` | Nothing decorative behind the text there |
| its own colour strings and `seconds` | `lib/glow.ts`, `lib/effect-numbers.ts` | One copy |

`blur` is in pixels, unlike Blur Text's `softness`, because it is the softness of a large light.

```ts
export interface AuroraOwnProps {
  /** Three colours, one per layer. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * Drift speed multiplier: `2` is twice as fast, `0` or less holds the light where it is. Default
   * `1` (a 20-second cycle). Another speed while the light moves puts it in another place.
   */
  speed?: number | undefined;
  /** Holds the light where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
  /** Softness of the light, in pixels, from 0 to 400. Default `80`. */
  blur?: number | undefined;
}
```

- **Tests to add:** the shared contract for continuous effects (§8.2); `colors` of one, two, four and none.
- **Tests to change:** the type check that forbids two colours goes. The browser test of muted text over the light uses the shared `worstContrast` (§8.3).

### 5.2 Gradient Text

| 0.1.0 | Becomes | Why |
|---|---|---|
| `text-transparent` | `[-webkit-text-fill-color:transparent]` | Chromium never counts text with a transparent `color` for Largest Contentful Paint |
| `print:bg-none print:text-inherit` | the same two, and `print:[-webkit-text-fill-color:currentColor]` | Without the third the words would now be invisible on paper |
| cut-off tails on "g" and "y" in tight lines | `py-[0.15em]` | A clipped background ends at the box |
| `useInView` and `usePageVisible` | `useRunning`, `pausedValue` | As in Aurora |
| callers' props last | own props last | §4.2 |
| `motion-reduce:animate-none` | nothing | The animation is inside a media query already |

```ts
export interface GradientTextOwnProps {
  /** Colours of the gradient, in order, any number. It loops back to the first. Default: the theme's cobalt and coral glows, deepened to stay readable. */
  colors?: readonly string[] | undefined;
  /**
   * Seconds for one pass of the gradient: a bigger number is slower. Default `6`. Another number
   * while it moves puts the gradient in another place. To stop it, use `paused`.
   */
  duration?: number | undefined;
  /** Holds the gradient where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
}
```

Classes on the root:

```
glowyx -mx-[0.22em] px-[0.22em] py-[0.15em]
bg-[length:200%_auto] bg-[linear-gradient(90deg,var(--glowyx-gradient-text-colors))] bg-clip-text
[-webkit-text-fill-color:transparent] selection:[-webkit-text-fill-color:currentColor]
forced-colors:bg-none forced-colors:[-webkit-text-fill-color:currentColor]
print:bg-none print:text-inherit print:[-webkit-text-fill-color:currentColor]
```

```css
@keyframes glowyx-gradient-text-pan{from{background-position:0% 50%}to{background-position:200% 50%}}
@media (prefers-reduced-motion: no-preference){[data-glowyx-gradient-text]{animation:glowyx-gradient-text-pan var(--glowyx-gradient-text-duration) linear infinite}}
[data-glowyx-gradient-text][data-paused]{animation-play-state:paused}
```

- The default colours are `deepen(cobalt, 70)` and `deepen(coral, 70)`, which are 0.1.0's values.
- **`py-[0.15em]` has no negative margin beside it.** In a line of text the padding moves nothing. On a heading made with `render`, a margin class of ours would take the place of the heading's own margin on a page without Tailwind. The heading grows by .3em instead. Shimmer Text does the same.
- **On paper it is plain text,** in the colour of the text around it, as in 0.1.0. Browsers leave backgrounds out of a printed page, and here the background is the words. A caller's own `colors` don't print either. Shimmer Text takes the first and the third of these classes, and prints in its own resting colour.
- **For the changeset (§9.3):** Gradient Text made into a whole heading is .3em taller than before.
- **Tests to add:** the shared contract; the classes above; one, three and no colours. In a browser: every point of the gradient keeps 4.5:1 over a whole cycle, in both modes, and "gypsy" in a tight line height has the painted pixels of plain text below the baseline.
- **Tests to change:** "Gradient Text paints its words" in `e2e/package.spec.ts` expects a transparent `color`. It now looks at `-webkit-text-fill-color`. "Gradient Text prints in the colour of its heading" looks at both, because a check of `color` alone would pass with invisible words. The unit test that wants `motion-reduce:animate-none` loses that line.
- **Docs:** the note "Whole headings" goes, because the tails are drawn now, and with it its half of the test in `components.test.ts`.

**Both pages:** `pausesNote`, which ends the motion text of every continuous effect that freezes, now closes with "Give people a button that sets `paused`."

## 6. The effects

Each section holds what is particular to one effect. What it leaves out is in §4.

### 6.1 Split Text (`split-text`)

#### Purpose
Text that arrives as light, letter by letter, and cools into its own colour. For a page's headline, a section title, or a short statement.

#### Props
```ts
export interface SplitTextOwnProps {
  /** The text to reveal: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /** What lights up one after another. Default `"letter"`. */
  by?: "letter" | "word" | undefined;
  /** The light at the leading edge, then the light it cools through on its way to the text colour. Default: the theme's coral glow, then its cobalt one, slightly deepened. */
  colors?: readonly string[] | undefined;
  /** Seconds each letter or word takes to cool to the text colour. Default `0.8`. */
  duration?: number | undefined;
  /** Seconds between one letter or word and the next. Default: `0.03` for letters and `0.08` for words, less in long text so the last one starts within half a second. */
  stagger?: number | undefined;
  /** Seconds to wait before the first one. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the text comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type SplitTextProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  SplitTextOwnProps;
```
Root: `<span>`. No parts. `render={<h1 />}` makes the root the heading itself. Children are text only, because elements can't be cut into letters. To mix in a link or Gradient Text, put them beside it and use `delay`.

- `by`: the spec asks for letters or words. Words suit a sentence under the headline.
- `colors`: the light is the effect. The defaults are `[coral, deepen(cobalt, 90)]`, through `pickColors` (§4.8).
- `duration`, `stagger`, `delay`: its pace, and its place in a sequence.
- `replay`: a section people come back to can light up again.

#### Structure and values
A coral edge runs along the line. Behind it is a clean band of cobalt, and behind that the letters are ink. Coral turns to cobalt in 24 ms, so few letters at a time are the mauve between them: one in a text of up to 21 letters, two in the 34 of the example below, three in 60. Each word rises 0.4 em as its first letters appear.

```css
@keyframes glowyx-split-text-rise{from{transform:translateY(.4em)}}
@keyframes glowyx-split-text-cool{from{opacity:.003;color:var(--glowyx-split-text-edge)}22%{opacity:1;color:var(--glowyx-split-text-edge)}25%{color:var(--glowyx-split-text-body)}45%{color:var(--glowyx-split-text-body)}}
@keyframes glowyx-split-text-gap{from{opacity:.003}}
@media screen and (prefers-reduced-motion: no-preference){
[data-glowyx-split-text] [data-split-text-word]{animation:glowyx-split-text-rise calc(var(--glowyx-split-text-duration) * .8) cubic-bezier(.2,.7,.2,1) calc(var(--glowyx-split-text-delay) + var(--glowyx-split-text-hold, 0s) + var(--glowyx-split-text-index) * var(--glowyx-split-text-stagger)) backwards}
[data-glowyx-split-text] [data-split-text-letter]{animation:glowyx-split-text-cool var(--glowyx-split-text-duration) linear calc(var(--glowyx-split-text-delay) + var(--glowyx-split-text-hold, 0s) + var(--glowyx-split-text-index) * var(--glowyx-split-text-stagger)) backwards}
[data-glowyx-split-text] [data-split-text-gap]{animation:glowyx-split-text-gap calc(var(--glowyx-split-text-duration) * .22) linear calc(var(--glowyx-split-text-delay) + var(--glowyx-split-text-hold, 0s) + var(--glowyx-split-text-index) * var(--glowyx-split-text-stagger)) backwards}
[data-glowyx-split-text][data-reveal=playing]{--glowyx-split-text-hold:.15s}
[data-glowyx-split-text][data-reveal=armed] [data-split-text-copy]{visibility:hidden}
[data-glowyx-split-text][data-reveal=armed] :is([data-split-text-word],[data-split-text-letter],[data-split-text-gap]){animation:none}
[data-glowyx-split-text][data-reveal=done] :is([data-split-text-word],[data-split-text-letter],[data-split-text-gap]){animation:none}}
```

| | Value |
|---|---|
| Each letter | 0.8 s, linear: opacity .003 to 1 by 22% (0.18 s), coral all that time; cobalt from 25% to 45%; its own colour at 100% |
| Each word's rise | `translateY(.4em)` to 0 over 0.64 s, `cubic-bezier(.2,.7,.2,1)`, starting with the word's first letter |
| Gap between letters | `min(0.03, 0.5 / (letters - 1))` s. Between words, `min(0.08, 0.5 / (words - 1))` s |
| "Light that moves only while you can see it" (34 letters) | All readable at 0.7 s, all ink at 1.3 s |

Inline custom properties on the root: `--glowyx-split-text-edge`, `-body`, `-duration`, `-stagger`, `-delay`. The three times are written by `seconds` (§4.3). On each word and letter: `--glowyx-split-text-index`, its place in the order (a word has its first letter's). Words are `[data-split-text-word]`, letters `[data-split-text-letter]`, spaces `[data-split-text-gap]` with the index of the letter after them, and the visible copy `[data-split-text-copy]`. With `by="word"`, a word holds one letter span with the whole word in it.

| Element | Classes |
|---|---|
| Root | `glowyx relative [text-decoration:inherit]` |
| Hidden copy | `glowyx sr-only select-none` |
| Visible copy | `glowyx [text-decoration:inherit]` |
| Word | `glowyx [text-decoration:inherit]`, and `inline-block max-w-full indent-0` unless the text is `inline` (§4.7) |
| Letter, space | none |

#### Behaviour
- **The reveal** is `useReveal(ref, { replay, subject: text ? 1 : 0 })`. The last letter's `onAnimationEnd` calls `settle`.
- **Letters are plain inline spans inside a word that moves as one.** That is the main decision. Chromium and Firefox keep the kerning, so every word sat within 0.2 px of plain text there. Loose `inline-block` letters are up to 6% wider. The words also stay findable and double-clickable.
- **WebKit drops kerning between spans**, whatever we do: "AVATAR" is 263.5 px there, against 248.5 px at 60 px. The structure never changes, so nothing shifts. Use `by="word"` where the exact shape matters: a word then sat within 0.8 px of plain text there too.
- **Nothing measures layout.** A resize only re-wraps lines.
- **Changing the text:** after the reveal, the new text appears at once. During it, letters that stay carry on, and new ones join at their own time. A new `key` replays it.
- **A text that gets shorter during the reveal** can end on a letter that has arrived already, and no event will come from it. So the effect asks after each change, and any letter still on its way then appears at once:

  ```ts
  useEffect(() => {
    const letters = ref.current?.querySelectorAll("[data-split-text-letter]");
    if (letters?.[letters.length - 1]?.getAnimations?.().length === 0) settle();
  }, [text, by, settle]);
  ```
- **Changing the colours or times in mid-flight** changes the running animation at once.
- **Unmount:** the observer and the focus listener go. Nothing else is running.

#### Without motion or script, off screen, paused, forced colours
- **Reduced motion:** the final text, from first paint.
- **No script:** it plays at load.
- **Off screen:** held until it is seen (§4.6).
- **Forced colours:** the system's text colour throughout. The letters still fade and rise.
- **Print:** the final text.

#### Assistive tech and keyboard
The heading, link or button that holds it is named by the plain string. Nothing takes focus. Text inside a link is readable by a screen reader even while it is held.

Coral is below 4.5:1 on the light background, for 0.2 s per letter, once. A letter that arrives once is judged by its end state (§4.7), which is the caller's own colour. The cobalt after it keeps 4.5:1.

#### Edge cases
- **Empty:** an empty root with two empty spans. Text that arrives later, as in `<SplitText>{data?.title ?? ""}</SplitText>`, plays when it comes.
- **One letter:** one letter, no gap.
- **Very long:** the gaps shrink, so it still ends in 1.3 s. Above about 60 letters use `by="word"`: every letter is an element with its own animation.
- **A word wider than its box** overflows as plain text does. With `break-words` on the parent it breaks inside the word, because the word has `max-w-full`. The next word then starts a new line, so the text can be one line taller than plain text. Checked in all three engines.
- **320 px:** wraps as plain text. The page's width stayed 320 px throughout.
- **Right-to-left:** see §4.7. Arabic stays joined. One difference: an all-Latin sentence on a right-to-left page keeps its final `!` at the right of the last word, where plain text would throw it to the left.
- **Half a word:** `Buy<SplitText>now</SplitText>` is read with a space, because the hidden copy is absolutely positioned. Reveal whole words.
- **Inside Gradient Text:** not supported. That effect paints through its text, and moving pieces fall outside it.

#### Cost
About 1.3 s of main-thread work, then nothing. Fading and colouring letters runs on the main thread in every engine, and it buys the kerning. Looped for the measurement, 34 letters held 60 frames a second on the slowed CPU, with no layouts and 640 to 815 ms/s of main-thread time. Played once, the page also made about 25 small layouts a second as letters started and finished.

The Largest Contentful Paint is at first paint in Chromium and Firefox. The element it names is one letter, so on a page with a bigger picture or paragraph that one wins. People see the letters about 0.1 s later: the metric is kept fair to the page, not improved.

#### Tests
**Unit (jsdom)**
- The full string is in one element with `sr-only select-none`, and the pieces are in an `aria-hidden` one. The heading's accessible name is the string.
- The pieces joined up equal the string, for the table in §4.7.
- Gaps: 0.03 for five letters, `0.5 / (n - 1)` for a hundred, and exactly the prop when `stagger` is given. A `duration` of `NaN` and a `delay` of -1 give `0s`.
- With no `colors`, `-edge` is coral and `-body` is `deepen(cobalt, 90)`. One colour given fills both.
- `inline` text has no `inline-block` class and no `dir`. Other text has both.
- `data-reveal`: none at first; `armed` after `triggerIntersection(el, false)`; `playing` after `true`; `done` after `animationend` on the last letter; `done` at mount when `getAnimations()` is empty.
- Empty at mount and so `done`, then given a text while `getAnimations()` holds an animation: no `data-reveal`. Another text after the reveal: still `done`.
- A shorter text during the reveal, with `getAnimations()` empty by then: `done`.
- Rendered as `h1`, armed, then rendered as `h2`: the new element is watched, and plays.
- Inside a link that matches `:focus-visible` (stub `matches`, because jsdom's own `:focus-visible` is no guide), focus takes it from `armed` to `done`, and it is not armed again.
- `renderToString` works and has no `data-reveal`.

**Real browser**
1. With scripts off, every piece has opacity 1 two seconds after load.
2. Below the fold: held after hydration, shown 2 s after scrolling to it, still shown after scrolling away and back.
3. Tab to a link below the fold that holds a Split Text: every letter visible within 100 ms.

#### Examples and docs
- **Description:** the first sentence of Purpose.
- **Usage:**

  ```tsx
  export function Headline() {
    return (
      <h1>
        <SplitText>Light that moves</SplitText>
      </h1>
    );
  }
  ```

- `split-text-headline`, **"Headline"**: an `<h2>` by letter, and a sentence below with `by="word"` and `delay={0.35}`.
- `split-text-on-scroll`, **"On scroll"**: a section title below the fold, an `<h4>`, and a button that replays it with a new `key`.
- The note "Playing it again" (§7).
- **Accessibility:** "Screen readers get the whole text once, as ordinary words, and people can select and copy it. Right-to-left and joined scripts light up word by word."
- **Motion:** "Plays once, when it is first seen, and ends within about 1.3 seconds however long the text is. It starts without JavaScript. People who ask for reduced motion see the finished text at once."

#### Not chosen
- **Letters that rise one by one as `inline-block`:** almost the same picture, but it loses kerning everywhere and can't be found by word in Chromium.
- **Cobalt to coral across the line:** the middle of a headline went purple.
- **Coral to cobalt over 24% of each letter's time:** 13 letters at once were mauve. Over 7% it was still three or four.
- **Cobalt only:** clean, but it read as tinted text, not as light cooling.
- **Fade and colour as two animations:** same picture, twice as many animations. Now one.
- **Swapping in plain text at the end:** moves the words in WebKit.
- **Moving words of an all-Hebrew text too:** a third layout mode for a 0.4 em rise.

### 6.2 Blur Text (`blur-text`)

#### Purpose
Text that comes into focus word by word, as its colours of light draw together. For a hero line or a quote that should arrive calmly.

#### Props
```ts
export interface BlurTextOwnProps {
  /** The text to reveal: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /** The colours the light splits into while it is out of focus: left, then right. Default: the theme's coral glow and its cobalt one, slightly deepened. */
  colors?: readonly string[] | undefined;
  /** How far out of focus a word starts, as a share of the font size, from 0 to 0.5. Default `0.1`. */
  softness?: number | undefined;
  /** Seconds each word takes to come into focus. Default `0.8`. */
  duration?: number | undefined;
  /** Seconds between one word and the next. `0` brings the whole text into focus at once. Default `0.08`, less in long text so the last word starts within half a second. */
  stagger?: number | undefined;
  /** Seconds to wait before the first word. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the text comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type BlurTextProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  BlurTextOwnProps;
```
Root: `<span>`. No parts. Children are text only, as in Split Text.

- `softness`: how strong the effect is. It is a share of the font size and not pixels, as Aurora's `blur` is, so a headline and a paragraph look equally soft. The two lights start three times as far to each side, so they read as two and not as one smudge. The value goes through `within(softness, 0, 0.5, 0.1)`. At 0 nothing is blurred: both lights lie on the word, so it arrives in the first colour and turns to ink.
- `colors`: the two fringes. The defaults are `[coral, deepen(cobalt, 90)]`, through `pickColors` (§4.8).
- There is no `by`: letters blurred one by one are illegible longer and cost a filter each. `stagger={0}` brings the whole text in together.

#### Structure and values
Out of focus, light splits: coral to the left, cobalt to the right, with almost no ink between. As the word comes into focus the two meet and the ink appears. Nothing moves and nothing grows, so the line sits still while it sharpens.

```css
@keyframes glowyx-blur-text-focus{from{opacity:.003;filter:blur(calc(var(--glowyx-blur-text-softness) * 1em));color:color-mix(in oklab,currentColor 4%,transparent);text-shadow:calc(var(--glowyx-blur-text-softness) * -3em) 0 var(--glowyx-blur-text-left),calc(var(--glowyx-blur-text-softness) * 3em) 0 var(--glowyx-blur-text-right)}35%{opacity:1}}
@keyframes glowyx-blur-text-gap{from{opacity:.003}}
@media screen and (prefers-reduced-motion: no-preference){
[data-glowyx-blur-text] [data-blur-text-word]{animation:glowyx-blur-text-focus var(--glowyx-blur-text-duration) cubic-bezier(.3,.4,.2,1) calc(var(--glowyx-blur-text-delay) + var(--glowyx-blur-text-hold, 0s) + var(--glowyx-blur-text-index) * var(--glowyx-blur-text-stagger)) backwards}
[data-glowyx-blur-text] [data-blur-text-gap]{animation:glowyx-blur-text-gap calc(var(--glowyx-blur-text-duration) * .35) linear calc(var(--glowyx-blur-text-delay) + var(--glowyx-blur-text-hold, 0s) + var(--glowyx-blur-text-index) * var(--glowyx-blur-text-stagger)) backwards}
[data-glowyx-blur-text][data-reveal=playing]{--glowyx-blur-text-hold:.15s}
[data-glowyx-blur-text][data-reveal=armed] [data-blur-text-copy]{visibility:hidden}
[data-glowyx-blur-text][data-reveal=armed] :is([data-blur-text-word],[data-blur-text-gap]){animation:none}
[data-glowyx-blur-text][data-reveal=done] :is([data-blur-text-word],[data-blur-text-gap]){animation:none}}
```

| | Value |
|---|---|
| Each word | 0.8 s, `cubic-bezier(.3,.4,.2,1)` for each keyframe step |
| Blur | 0.1 em to 0 |
| Fringes | `text-shadow` at -0.3 em and +0.3 em, drawn in to 0 and faded out |
| Ink | 4% of its colour, to full |
| Opacity | .003 to 1 by 35% |
| Gap between words | `min(0.08, 0.5 / (words - 1))` s |
| "Every word arrives soft, then finds its edge" (8 words) | First word sharp enough to read at about 0.3 s, all sharp by 1.3 s |

Root properties: `--glowyx-blur-text-left`, `-right`, `-softness`, `-duration`, `-stagger`, `-delay`. Each word is `[data-blur-text-word]` with `--glowyx-blur-text-index`, each space `[data-blur-text-gap]` with the index of the word after it, and the visible copy `[data-blur-text-copy]`. The classes are those of Split Text, and `seconds` writes the three times.

#### Behaviour
One CSS animation per word, and `useReveal(ref, { replay, subject: text ? 1 : 0 })`. The last word's `onAnimationEnd` calls `settle`. Everything else is as in Split Text: no measuring, a new text appears at once after the reveal, one that gets shorter during it is asked about its last word in the same way, a new `key` replays it. Kerning is untouched in every engine because words are never cut: words sat within 1.02 px of plain text, line breaks included.

#### Without motion or script, off screen, paused, forced colours
As Split Text. In forced colours the browser drops the shadows and forces the ink, so the words simply go from soft to sharp in the system colour. Reduced motion removes the whole reveal. WCAG 2.3.3 doesn't ask for that, because it leaves blurring out of what it calls motion. It is our own choice: the two lights travel towards the word, and a page that sharpens is not still.

#### Assistive tech and keyboard
As Split Text. A word is hard to read for about 0.3 s, once.

#### Edge cases
- **Empty, one word, 320 px, links, headings, panels:** as Split Text. Text that arrives later plays when it comes.
- **Very long:** ends in 1.3 s. Keep it to a sentence or two: each word is a filter of its own.
- **Right-to-left:** words stay in the browser's order and come into focus one after another. `left` and `right` are the physical sides.
- **Japanese, Chinese, Thai:** text without spaces comes into focus as one piece, which is what `stagger={0}` does elsewhere.
- **Small text:** below 20 px the two lights overlap and look like bad printing. The docs say so in a note, and show it at 28 px and up only.
- **A parent with `overflow: hidden` and no padding** cuts the soft edge, which reaches about 0.7 em.

#### Cost
The same method as Split Text. Eight words held 60 frames a second in all runs but one, with 48 to 59 layouts a second and 630 to 875 ms/s of main-thread time, for 1.3 s and then nothing. The layouts come from animating `text-shadow`. The rule against a layout per frame is for continuous effects, and this one ends.

The cost of the blur on a real iPhone is not known. Try the headline on one before release (§10).

The Largest Contentful Paint is a word of the headline, at first paint, in Chromium and Firefox.

#### Tests
**Unit:** the same list as Split Text without the letters, and with `-left` and `-right` for the colours, plus the last word settling it, and `softness` reaching the root's custom property: -1 gives 0, 9 gives 0.5 and `NaN` gives 0.1.

**Real browser**
1. In Chromium, Firefox and WebKit, 2 s after load every word's `filter` is `none` and its opacity 1. A stuck blur is the bug a person would see.
2. The words of plain and blurred text at 320 px sit within 1.5 px of each other.

#### Examples and docs
- **Description:** the first sentence of Purpose.
- **Usage:**

  ```tsx
  export function Headline() {
    return (
      <h1>
        <BlurText>Every word finds its edge</BlurText>
      </h1>
    );
  }
  ```

- `blur-text-hero-line`, **"Hero line"**: a headline, with plain text under it.
- `blur-text-all-at-once`, **"All at once"**: a quote at 28 px with `stagger={0}` and `duration={1.2}`.
- The note "Playing it again" (§7), and a note "Size": "Use it at 28 px and up. Below 20 px the two lights overlap and look like bad printing: light a paragraph up with Split Text by word."
- **Accessibility:** "Screen readers get the whole text once, as ordinary words, and people can select and copy it. Each word is soft for about a third of a second."
- **Motion:** "Plays once, when it is first seen, and ends within about 1.3 seconds. It starts without JavaScript. Blurring costs more than fading, so use it for a line or two, not a page. People who ask for reduced motion see sharp text at once."

#### Not chosen
- **A stronger blur with closer lights** (0.16 em and 0.24 em): a grey-mauve smudge, brown in dark mode. 0.22 em with the new blur was better, but the lights still ran together inside each letter.
- **Blur and fade alone:** grey fog. It could be anybody's.
- **Fringes round solid ink:** the ink hides them, and the word just looks smudged.
- **Blurred copies that cross-fade** (ruled out without building): cheaper on paper, but the copies must be absolutely positioned, and that fails for inline words that wrap, such as Thai and Arabic.
- **A slight zoom:** a second idea, and neighbouring words touch.

### 6.3 Animated List (`animated-list`)

#### Purpose
A list whose items arrive one by one, each lit from behind. Items added later arrive the same way, and the others move over to make room. For activity feeds, notifications, feature lists and search results.

#### Props
```ts
export interface AnimatedListOwnProps {
  /** The items: an `<li>` each, or a component that passes `style` and its other props to one. Give them keys. */
  children?: ReactNode | undefined;
  /** The light each item arrives in. It shows round items that have a background, such as cards. Default: the theme's cobalt glow. */
  color?: string | undefined;
  /** Seconds each item takes to settle. Default `0.7`. */
  duration?: number | undefined;
  /** Seconds between the first item and the second. The gaps shrink down the list, so the last item starts within eight of them. Default `0.08`. */
  stagger?: number | undefined;
  /** Seconds to wait before the first item. Items added later don't wait. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the list comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type AnimatedListProps = Omit<useRender.ComponentProps<"ul">, "ref" | "children"> &
  AnimatedListOwnProps;
```
Root: `<ul>`. **No parts: the items are the caller's own `<li>`s.** Swapping `<ul>` for `<AnimatedList>` is the whole change. `render={<ol />}` gives an ordered list.

- **What an item may be:** an `<li>`, or a component that passes `style` and its other props to one, such as `<Card render={<li />}>`. Fragments are looked into, at any depth. A component that drops those props still shows, in the right place, but doesn't animate. The docs must say so.
- `color`: `cobalt` by default, not deepened, because it lies behind the item and not in text. One light, not two, because items keep coming and there is no first or last to run between.
- There is no exit animation: see "Not chosen".

#### Structure and values
Each item rises 0.75 rem over a soft glow that shows round its edges and in the gaps, holds while it lands, then fades. **The light needs an item with a background**, such as a card. On bare rows of text there is almost nothing for it to shine round, so they only fade and rise. The docs say so, and both examples are cards.

```css
@keyframes glowyx-animated-list-enter{from{opacity:.003;transform:translateY(.75rem);filter:drop-shadow(0 .25rem 1rem color-mix(in oklab,var(--glowyx-animated-list-color) 45%,transparent))}40%{opacity:1;filter:drop-shadow(0 .25rem 1rem color-mix(in oklab,var(--glowyx-animated-list-color) 45%,transparent))}}
@media screen and (prefers-reduced-motion: no-preference){
[data-glowyx-animated-list] [data-animated-list-item]{animation:glowyx-animated-list-enter var(--glowyx-animated-list-duration) cubic-bezier(.2,.7,.2,1) calc(var(--glowyx-animated-list-delay) + var(--glowyx-animated-list-hold, 0s) + var(--glowyx-animated-list-order) * var(--glowyx-animated-list-stagger)) backwards}
[data-glowyx-animated-list] [data-animated-list-item][data-animated-list-late]{animation-delay:calc(var(--glowyx-animated-list-order) * var(--glowyx-animated-list-stagger))}
[data-glowyx-animated-list][data-reveal=playing]{--glowyx-animated-list-hold:.15s}
[data-glowyx-animated-list] [data-animated-list-item][data-animated-list-entered],[data-glowyx-animated-list][data-reveal=armed] [data-animated-list-item]{animation:none}
[data-glowyx-animated-list][data-reveal=armed] [data-animated-list-item]:not([data-animated-list-entered]){opacity:0}}
@media (forced-colors: active){
[data-glowyx-animated-list]{--glowyx-animated-list-color:transparent!important}}
```

| | Value |
|---|---|
| Each item | 0.7 s, `cubic-bezier(.2,.7,.2,1)`, `translateY(.75rem)` to 0, opacity .003 to 1 by 40% |
| Light | `drop-shadow(0 .25rem 1rem …)`, 45% of `color`, full until 40%, then out |
| Item *i* starts at | `delay + stagger × 8 × (1 - (7/8)^i)`: 0, 0.08, 0.15, 0.21, 0.26 s… and never past 0.64 s |
| Four items | Settled at 0.9 s. Any number: at 1.34 s |
| Items added later | The same animation at once: no `delay`, no hold. Several at a time go in order from 0 |
| Items making room | `translate` from the old place to the new, 0.45 s, `cubic-bezier(.2,.7,.2,1)`, `composite: "add"` |

Classes on the root: `glowyx relative`. `relative` makes the list the origin of its items' `offsetTop`: without it, something above the list that changes height would make every item slide.

Root properties: `--glowyx-animated-list-color`, `-duration`, `-stagger`, `-delay`, the times written by `seconds`. Each item gets `data-animated-list-item` and, in its `style`, `--glowyx-animated-list-order`. Script adds `data-animated-list-late` to items added later and `data-animated-list-entered` to finished ones.

#### Behaviour
- **First paint:** `Children.map` and `cloneElement` mark the items, so the server's HTML animates with no script. React 19's `Children.map` also unwraps the lazy elements that Server Components can send. The docs site is a Next.js app, and its "Feature list" example is drawn on the server: the built page shows whether every item is marked.
- **After each commit,** a layout effect compares the root's children with those of the last commit:
  - Same elements in the same order: nothing more. No layout is read.
  - New elements: marked late and numbered from 0.
  - Elements that moved: animated from their old `offsetTop` and `offsetLeft`, but only if on screen before or after. `offsetTop` ignores transforms, so an animation under way doesn't disturb it.
- **Rows that the browser holds in place don't slide.** When an item is added or taken away above what people are reading, scroll anchoring keeps the visible rows where they are, and a slide would shake them. So no item is moved when nothing in front of the first difference between the old order and the new one is on screen: the item before it ends above the visible part or, if the first item differs, the list begins above it. A browser without scroll anchoring moves the rows in one step there.
- **On screen** means below `visibleTop(list)` and above the bottom of the window. A place in the list is the root's `getBoundingClientRect().top`, plus its `clientTop`, minus its `scrollTop`, plus the item's `offsetTop`. Read these after the items' offsets: by then the browser has adjusted the scroll.

  ```ts
  /** Where the visible part begins: under the top of everything scrolled that is the list or holds it. */
  function visibleTop(list: HTMLElement): number {
    let top = 0;
    for (let el: Element | null = list; el; el = el.parentElement) {
      if (el.scrollTop) top = Math.max(top, el.getBoundingClientRect().top + el.clientTop);
    }
    return top;
  }
  ```
- **`composite: "add"`** lets a second insertion land on a first one that is still moving. The two offsets add up, so nothing jumps.
- **Each item keeps the order it entered with.** React rewrites the order when an item is put above. The layout effect puts the old one back before paint, or a running animation would jump.
- **A `ResizeObserver` on the root and on every item** notes new positions after a resize or when an item's own content grows, without animating them. The items need it because a list of a fixed height keeps its size when one of them grows. `useAttach` makes the observer. An item is observed when it is first seen and let go when it is gone.
- **Finished items** are marked `entered` when their animation ends, so showing a hidden list doesn't replay them. That does `done`'s job item by item. The list never calls `settle`. When the hook says `done`, because the reveal ended before hydration or because focus reached a control that holds the list, every item is marked. The root then shows `data-reveal="done"`, as in the other reveals; after an ordinary reveal it stays at `playing`, or at none, and the items' own marks say that they have settled.
- **Items that ended before hydration** while later ones still run are marked when the list attaches: those with no animation named `glowyx-animated-list-enter` in their own `getAnimations()`, where that function exists. A held list skips this, because none of its items has an animation.
- **Held is a new beginning.** When the state becomes `armed`, and only then, a layout effect takes `late` and `entered` off every item. While the list is held, its items are numbered by their place, and one that is added is not late. Clearing the marks at every commit would hide an item that focus has just shown: that one keeps its mark until the list is held again.
- **Another `render` element** makes new copies of all the items. They are marked `entered` unless the list is held, so changing `<ul>` to `<ol>` doesn't play it again.
- **The server:** React 18 warns about `useLayoutEffect` there, so it is chosen once at module scope with `typeof document`, which touches nothing.
- **StrictMode:** the second run finds every item known. Checked in React 18.2 and 19.
- **Unmount:** both observers and the focus listener go. The browser drops the animations with the elements.
- **Reordering** gets the same move for nothing.

#### Without motion or script, off screen, paused, forced colours
- **Reduced motion:** items are simply there. Added items appear, and the others move without animation. The script asks `useReducedMotion`; the CSS uses the media query.
- **No script:** the list plays at load.
- **Off screen:** the list is held as one, and plays when any of it is seen. Items added while it is held wait with the rest.
- **Forced colours:** the light is off. Items still fade and rise.
- **Print:** every item.

#### Assistive tech and keyboard
- It stays a list: axe-core 4.14 found nothing in React 18.2 or 19.3, and the tree is a list with its items. `role="list"` is set when the root is a `<ul>` or `<ol>`, because Safari drops the role from a list without markers. With any other `render` element no role is set, so give one if it is a list. A caller's own `role` stays: the key is left out then, because own props come last (§4.2). The shared contract (§8.2) changes the root to a `<section>` and wants every attribute kept, so this effect's test gives it a `role="list"` of the caller's.
- **Tabbing into an item shows it at once,** whole and without its light. Otherwise someone tabbing down the page could wait most of a second to see where their focus is. Checked on the eighth item of a held list, in Chromium and WebKit.
- Focus stays put when items are added, because the elements stay. So do the rows on screen when an item is added above them, wherever the browser has scroll anchoring.
- **New items are not announced.** Many feeds shouldn't be. When they matter, pass `aria-live="polite"` on the root. It is an ordinary prop.

#### Edge cases
- **Empty:** an empty list. Items that arrive later enter in order.
- **One item:** no gap.
- **Hundreds:** the first ones come one by one, the rest within 0.64 s of the first. Only moved items that are on screen are animated: 10 of 300 in the check.
- **New keys for every item** (a new page of results): all enter again, in order.
- **No keys:** React reuses the elements, so an item put at the top looks like one added at the bottom. Say "give them keys" in the docs.
- **Item margins, `space-y-*`, `divide-y`:** work. In React 18 the `<style>` is the root's first child, so `first:`, `odd:` and `even:` on the items are one off there. `last:` is right.
- **An item with its own CSS animation** loses it to ours. **An item with an opacity of its own,** such as a read notification at 60%, goes to full strength and back while it enters. Put either on an element inside. The docs say so.
- **An item's own shadow or filter** is untouched once it has settled.
- **320 px:** the light makes no sideways scroll. Measured at 320 px throughout.
- **Right-to-left:** nothing goes sideways except items making room in a grid, and those are measured.
- **Nested lists:** an inner list keeps its own order. It is held while the outer one is.
- **Adding an item makes the list taller,** and what follows it moves at once. That is the caller's content growing, not the effect. Give a feed a fixed height if it matters.

#### Cost
Two lists of four items held 60 frames a second, with no layouts and 330 to 450 ms/s of main-thread time, for at most 1.34 s and then nothing. Putting an item on top every 0.7 s cost 12 to 13 layouts a second. With 300 items on the slowed CPU, putting one on top took 57 to 190 ms to the next frame, and a re-render that changed nothing took 32 to 91 ms, React's own work included.

#### Tests
**Unit (jsdom)**
- Items are the same elements, in the same order, with their own `className`, `style`, `ref` and handlers. An item in a fragment is marked. A string child doesn't throw.
- Orders are `0, 1, 1.875, 2.641`. With `getAnimations()` holding `glowyx-animated-list-enter`, nothing is marked `entered` at mount. With only another animation in it, such as a spinner's, every item is.
- `render` changed from `<ul>` to `<ol>`: every item is `entered`, none is late, and an item added after that still enters.
- After a re-render with a new first item: only it has `data-animated-list-late`, its order is 0, and the old items keep theirs. Two added together get 0 and 1.
- `replay`, every item `entered`, then off screen: none is `entered` or late, and the orders are `0, 1, 1.875` again. An item added on top while the list is held has order 0 and isn't late. One that takes focus while the list is held is still `entered` after another render.
- Held, then rendered as `<ol>`: no item is `entered`.
- `role="list"` for `<ul>` and `<ol>`, none for `render={<div />}`, and a caller's own `role` stays.
- Focus inside an item marks it `entered`. A caller's own `onFocus` and `onAnimationEnd` still run.
- With `setReducedMotion(true)` and a stubbed `Element.prototype.animate`, moving items don't call it. (jsdom has no layout: stub `offsetTop` to test the call itself.)
- With the root's top stubbed at -20, an item added on top moves nothing, though the others are on screen. With it at 100, the others move.
- `triggerResize` on an item notes its new place: the next item added on top moves it from there.
- axe and `renderToString`.

**Real browser**
1. Put an item on top. Within 100 ms the old first item is between its two places, and 1 s later it is in its new one with `translate: none`.
2. Tab to a button in the eighth item of a list below the fold. That item has opacity 1 on the next frame.
3. Scrolled into a long list, put an item on top: a visible row stays within 1 px on every frame. The same in a list that scrolls by itself, and in one inside a scrolling panel.
4. In a list of a fixed height, let the first item grow by 80 px, then put another on top: the second item never goes above where it was.

#### Examples and docs
- **Description:** the first sentence of Purpose.
- **Usage:**

  ```tsx
  export function Activity() {
    const events = [
      { id: 1, text: "Ana joined the team" },
      { id: 2, text: "Version 2 is live" },
    ];

    return (
      <AnimatedList style={{ display: "grid", gap: 12 }}>
        {events.map((event) => (
          <li key={event.id}>{event.text}</li>
        ))}
      </AnimatedList>
    );
  }
  ```

- `animated-list-activity-feed`, **"Activity feed"**: cards, and a button that adds one on top.
- `animated-list-feature-list`, **"Feature list"**: cards with `color="var(--glow-2)"`.
- **A note on `color`:** "The light shines round items that have a background. Bare rows only fade and rise."
- The note "Playing it again" (§7).
- **A note on items:** "Each item is an `<li>`, or a component that passes `style` and its other props to one, such as `<Card render={<li />}>`. Give items keys. An item's own animation or opacity belongs on an element inside it."
- **Accessibility:** "It stays an ordinary list, read in full from the start. New items are not announced: add `aria-live="polite"` when people need to hear them. An item that gets keyboard focus shows at once."
- **Motion:** "Items enter once, when the list is first seen, and all of them have settled in about 1.3 seconds. Items added later enter as they arrive, and the others slide to make room. It starts without JavaScript. People who ask for reduced motion see the list as it is."

#### Not chosen
- **An `AnimatedListItem` part:** one more thing to import and forget. Lists are already made of `<li>`.
- **Wrapping each child in our own `<li>`:** callers would lose the element they need to style, label and key, and an `<li>` inside it would be invalid.
- **A gradient across bare rows, so that they light up too:** a second look for the same effect, and it would paint over an item's own background.
- **Cobalt at full strength:** neon. 45% reads as light behind the card.
- **A light that travels down behind the list:** needs the list's height before script, or pushes out past its edges and makes scrollbars.
- **`box-shadow`:** draws a box round plain rows, and close to a focus ring in cobalt.
- **Equal gaps:** either a long list takes seconds, or a short one is a blur.
- **Each item entering when it is scrolled to:** rows appearing under your eyes while you read a long list get in the way.
- **An exit animation:** needs removed items kept alive, by a wrapper or a delayed removal. The gap already closes smoothly.
- **Growing the new item's height:** a layout every frame.

### 6.4 Typewriter (`typewriter`)

#### Purpose
Text that types itself, each letter still lit from the caret as it lands: coral, then cobalt, then ink. For a headline that should be read in order, or a slot that names several things in turn.

#### Props

```ts
export interface TypewriterOwnProps {
  /** The text to type. With several, each is typed, held and erased before the next. */
  text: string | readonly string[];
  /** Typing speed multiplier: `2` is twice as fast, `0` or less holds still, as `paused` does. `1` is 24 letters a second, and faster in long texts, so that none takes more than 3 seconds. Default `1`. */
  speed?: number | undefined;
  /** Seconds each text stays before it is erased. Only for several texts. Default `2`. */
  interval?: number | undefined;
  /** Start again after the last text. `false` stops there and leaves it on the page. Default `true`. */
  loop?: boolean | undefined;
  /** Show the caret. Default `true`. */
  caret?: boolean | undefined;
  /** Two lights: the caret with the letters it has just typed, and the one they cool from. Default: the theme's coral and cobalt. */
  colors?: readonly string[] | undefined;
  /** Seconds to wait before the first text. Default `0`. */
  delay?: number | undefined;
  /** Type the text again each time it comes back into view. Only for one text: several already repeat. Default `false`. */
  replay?: boolean | undefined;
  /** Show the current text whole and stay on it until it is `false` again. Default `false`. */
  paused?: boolean | undefined;
  /** What screen readers read instead of the texts joined with commas. */
  label?: string | undefined;
}

export type TypewriterProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  TypewriterOwnProps;
```

Root: `<span>`. No parts, and no `children`: the text is `text`, because an array of strings can't be told apart from what JSX makes of `Hello {name}`.

- `text`: the content. An array makes it a cycle.
- `speed`: the first thing people tune.
- `interval`, `loop`: the pace of a cycle, and whether it ends on its last text. It needs a pause button either way (§4.14).
- `caret`: some headlines want only the light.
- `replay`: as on every effect that plays once. It does nothing for several texts, because a cycle already repeats.
- `colors`, `delay`, `paused`: as in the rest of the library.
- `label`: the texts joined with commas are a list, and some sentences need better words.

#### Structure and values

Time is counted in ticks. One tick is one letter: `min(1/24, 3 / ticks) / rate` seconds, with `rate` from `useSpeed(speed, paused)`. `interval` and `delay` go through `safeSeconds` first. The colours are `pickColors(colors, [coral, deepen(cobalt, 90)])`.

| Moment | Value |
|---|---|
| Caret alone at the start | 8 ticks (0.33 s) |
| Each letter | 1 tick (41.7 ms) |
| Extra after `, ; :` before a space | 5 ticks |
| Extra after `. ! ?` before a space | 9 ticks. So nothing stops inside `0.2.0`, `10:30` or `...`, or after the last letter |
| A letter is lit and cools | `min(.6s, 14 ticks)`: coral for the first 14% (2 letters, 82 ms), then in one step cobalt, then to the text colour, ease-out |
| Caret at the end (one text, or the last of `loop={false}`) | 1.6 s: steady, one soft blink down to .15, then gone |
| A text holds (several) | `interval`, 2 s |
| After a pause (several) | the text is held for `interval` again, then erased |
| Erasing | half a tick per letter, from the end |
| Caret waits before the next text | `ceil(.6 / tick)` half ticks, about 0.3 s |

"Light that moves, then holds still." (35 letters) is typed in 2 s and the caret is gone at 3.6 s. Nothing takes more than 4.6 s at the default speed.

The caret is each piece's `::after`, shown only for that piece's turn. It is `max(2px, .055em)` wide and `.92em` tall, round, with a `.3em` glow, in raw coral. It is absolute, so it takes no room. On a right-to-left piece it sits on the left.

DOM for one text (custom properties shortened to `at`, `for`, `total`):

```html
<span data-glowyx-typewriter data-caret class="glowyx relative" style="front, light, delay, tick">
  <span class="glowyx sr-only select-none">Hi, you</span>
  <span aria-hidden="true">
    <span data-phase="type" style="total: 2.4333s">
      <span dir="ltr">
        <span data-typewriter-letter style="at: 0; for: 8"></span>        <!-- the caret alone -->
        <span data-typewriter-letter style="at: 8">H</span>
        <span data-typewriter-letter style="at: 9">i</span>
        <span data-typewriter-letter style="at: 10; for: 6">,</span>
        …
        <span data-typewriter-letter data-last="rest" style="at: 19">u</span>
```

With several texts, the root also gets `inline-grid max-w-full [text-decoration:inherit] [font-kerning:none] [font-variant-ligatures:none]`, and the visible copy `glowyx contents [text-decoration:inherit]`. In it:

```html
<!-- one sizer per text, in one grid cell -->
<span data-typewriter-size="landing pages" class="glowyx invisible col-start-1 row-start-1 min-w-0 select-none before:content-[attr(data-typewriter-size)]"></span>
<!-- only with loop={false}: the last text, uncut -->
<span data-typewriter-final class="glowyx absolute inset-y-0 start-0 -end-[0.1em] [display:none] [text-decoration:inherit]"><span dir="ltr">side projects</span></span>
<!-- the current text -->
<span data-phase="type" class="glowyx absolute inset-y-0 start-0 -end-[0.1em] [text-decoration:inherit]" style="total">…</span>
```

- The cell is as wide as the widest text and as tall as the tallest, and the current text lies over it.
- The .1em at the end of the line stops a rounding error from wrapping it.
- Kerning and ligatures are off so that the sizer and the cut-up text measure the same.
- `data-typewriter-final` is for the media where nothing is typed. It is hidden by `[display:none]` and not by `hidden`, which the prebuilt stylesheet leaves out (§4.13).
- `dir="ltr"` sits on an inner span, and is left out when `plan` says that a text is not left to right. On the outer one it would move the text to the left of a right-to-left page.

```css
@keyframes glowyx-typewriter-ink{0%{color:color-mix(in srgb,currentColor .2%,transparent);animation-timing-function:step-end}.01%{color:var(--glowyx-typewriter-front);animation-timing-function:step-end}14%{color:var(--glowyx-typewriter-light)}}
@keyframes glowyx-typewriter-gone{from,to{color:color-mix(in srgb,currentColor .2%,transparent)}}
@keyframes glowyx-typewriter-caret{from,to{opacity:1}}
@keyframes glowyx-typewriter-caret-back{from,to{opacity:1}}
@keyframes glowyx-typewriter-rest{0%,30%,62%,72%{opacity:1}46%{opacity:.15}100%{opacity:0}}
@keyframes glowyx-typewriter-typed{}
@keyframes glowyx-typewriter-held{}
@keyframes glowyx-typewriter-erased{}
[data-glowyx-typewriter] [data-typewriter-letter]{position:relative}
[data-glowyx-typewriter][data-caret] [data-typewriter-letter]::after{content:no-open-quote;position:absolute;left:100%;top:50%;margin:-.46em .05em 0;width:max(2px,.055em);height:.92em;border-radius:1em;background:var(--glowyx-typewriter-front);box-shadow:0 0 .3em var(--glowyx-typewriter-front);opacity:0}
[data-glowyx-typewriter][data-caret] [data-typewriter-letter][data-rtl]::after{left:auto;right:100%}
@media (prefers-reduced-motion: reduce),(forced-colors: active),print{[data-glowyx-typewriter] [data-typewriter-final]{display:block}
[data-glowyx-typewriter] [data-typewriter-final] ~ [data-phase]{display:none}
}
@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none){[data-glowyx-typewriter] [data-phase=type]{animation:glowyx-typewriter-typed var(--glowyx-typewriter-total) linear}
[data-glowyx-typewriter] [data-phase=hold]{animation:glowyx-typewriter-held var(--glowyx-typewriter-total) linear}
[data-glowyx-typewriter] [data-phase=erase]{animation:glowyx-typewriter-erased var(--glowyx-typewriter-total) linear}
[data-glowyx-typewriter] [data-phase=type] [data-typewriter-letter]{animation:glowyx-typewriter-ink min(.6s,14 * var(--glowyx-typewriter-tick)) ease-out calc(var(--glowyx-typewriter-delay) + var(--glowyx-typewriter-at) * var(--glowyx-typewriter-tick)) backwards}
[data-glowyx-typewriter] [data-phase=type] [data-typewriter-letter]::after{animation:glowyx-typewriter-caret calc(var(--glowyx-typewriter-for,1) * var(--glowyx-typewriter-tick)) linear calc(var(--glowyx-typewriter-delay) + var(--glowyx-typewriter-at) * var(--glowyx-typewriter-tick))}
[data-glowyx-typewriter] [data-phase=type] [data-typewriter-letter][data-last=rest]::after{animation:glowyx-typewriter-rest 1.6s ease-in-out calc(var(--glowyx-typewriter-delay) + var(--glowyx-typewriter-at) * var(--glowyx-typewriter-tick))}
[data-glowyx-typewriter] [data-phase=hold] [data-typewriter-letter][data-last=hold]::after{animation:glowyx-typewriter-caret var(--glowyx-typewriter-total) linear}
[data-glowyx-typewriter] [data-phase=erase] [data-typewriter-letter]{animation:glowyx-typewriter-gone 1ms linear calc(var(--glowyx-typewriter-off) * var(--glowyx-typewriter-tick) / 2) forwards}
[data-glowyx-typewriter] [data-phase=erase] [data-typewriter-letter]::after{animation:glowyx-typewriter-caret-back calc(var(--glowyx-typewriter-gap,1) * var(--glowyx-typewriter-tick) / 2) linear calc((var(--glowyx-typewriter-off) - var(--glowyx-typewriter-gap,1)) * var(--glowyx-typewriter-tick) / 2)}
[data-glowyx-typewriter][data-reveal=armed] *,[data-glowyx-typewriter][data-reveal=armed] *::after,[data-glowyx-typewriter][data-reveal=done] *,[data-glowyx-typewriter][data-reveal=done] *::after,[data-glowyx-typewriter][data-paused=asked] *,[data-glowyx-typewriter][data-paused=asked] *::after{animation:none!important}
[data-glowyx-typewriter][data-reveal=armed] [data-typewriter-letter]{color:color-mix(in srgb,currentColor .2%,transparent)}
[data-glowyx-typewriter][data-paused] *,[data-glowyx-typewriter][data-paused] *::after{animation-play-state:paused!important}
}
```

`content: no-open-quote` makes an empty box without a quoted string, which React 18 would escape.

The ticks come from this plan, which is pure and memoised per text (`cutInOrder` and `rightToLeft` are in §4.7):

```ts
/** Ticks the caret stands alone before the first letter. */
const lead = 8;

/** Extra ticks after a comma or the end of a sentence. */
function pauseAfter(text: string): number {
  return /[.!?]$/.test(text) ? 9 : /[,;:]$/.test(text) ? 5 : 0;
}

interface Piece {
  text: string;
  /** Tick it appears at. */
  at: number;
  /** Ticks until the next one appears. */
  for: number;
  /** Its letters, which is how long it takes to erase. */
  size: number;
  /** Letters from here to the end. */
  off: number;
  rtl: boolean;
}

function plan(text: string): { ltr: boolean; pieces: Piece[]; ticks: number; letters: number } {
  const { ltr, pieces: parts } = cutInOrder(text);
  const pieces: Piece[] = [];
  let ticks = lead;
  let letters = 0;
  let rtl = rightToLeft.test(parts[0] ?? "");
  parts.forEach((piece, i) => {
    // Its letters without combining marks. A space keeps the direction of the word before it.
    const size = /^\s/.test(piece) ? 1 : Array.from(piece.replace(/[\u0300-\u036f\u200d\ufe0f]/g, "")).length;
    if (/\S/.test(piece)) rtl = rightToLeft.test(piece);
    // Only before a space: a version, a time or an address is typed without a stop.
    const slot = size + (/^\s/.test(parts[i + 1] ?? "") ? pauseAfter(piece) : 0);
    pieces.push({ text: piece, at: ticks, for: slot, size, off: 0, rtl });
    ticks += slot;
    letters += size;
  });
  let off = letters;
  for (const piece of pieces) {
    piece.off = off;
    off -= piece.size;
  }
  return { ltr, pieces, ticks, letters };
}
```

The custom properties, without their prefix `--glowyx-typewriter-`. `tick` is in seconds, `rest` is `ceil(.6 / tick)`, and `goesOn` says that another text follows this one:

| On | Property | Value |
|---|---|---|
| The root | `front`, `light` | the two colours |
| | `tick` | `tick` |
| | `delay` | `delay` while the first text is typed, 0 after it |
| `data-phase` | `total`, in `type` | `ticks * tick`, and `interval` more if `goesOn`, otherwise 1.6 more. The first text adds its `delay` |
| | `total`, in `hold` | `max(.001, interval)` |
| | `total`, in `erase` | `(letters + rest) * tick / 2` |
| The caret alone | `at`, `for` | 0, 8 |
| | `off`, `gap`, if `goesOn` | `letters + rest`, `rest` |
| Each piece | `at`, `for` | from the plan. The last one's `for` is `interval / tick + for` if `goesOn` |
| | `off`, `gap`, if `goesOn` | `off` and `size` from the plan |

`for` and `gap` may be left out where they are 1.

#### Behaviour

The state is a text's number and its phase. This function corrects it during render, so nothing wrong is ever painted: `const next = follow(…); if (next !== now) setNow(next);`. `state` comes from `useReveal(ref, { replay: replay && !several, subject })`, where `subject` is the texts joined with line breaks. `RevealState` is in §4.6.

```ts
type Phase = "type" | "hold" | "erase";

interface Now {
  subject: string;
  /** Texts begun since the start. It keeps counting when the cycle goes round. */
  step: number;
  phase: Phase;
}

interface Told {
  subject: string;
  /** From `useSpeed`: `paused` is set, or the speed is 0 or less. */
  stopped: boolean;
  state: RevealState;
  goesOn: boolean;
}

/** Where the text has to be, whatever its clock says. The same object when nothing changes. */
function follow(now: Now, { subject, stopped, state, goesOn }: Told): Now {
  const first = now.step === 0 && now.phase === "type";
  // New texts start typing at once.
  if (now.subject !== subject) return { subject, step: 0, phase: "type" };
  // Paused, the text is all there. When it goes on, it is held for its interval first.
  if (stopped) return now.phase === "hold" ? now : { ...now, phase: "hold" };
  // Off screen and not seen yet: a new beginning, whatever came before it.
  if (state === "armed") return first ? now : { subject, step: 0, phase: "type" };
  // The first of several is whole without its clock's event, so the cycle goes on from there.
  if (state === "done" && first && goesOn) return { ...now, phase: "hold" };
  return now;
}
```

- **The clock** is the own animation of the span with `data-phase`: `typed`, `held` or `erased`, `total` seconds long. That span is keyed by subject and step, so each text is a new element and starts from zero. At its `animationend` (checked with `event.target === event.currentTarget`), if another text follows, `erase` moves on to the next step's `type`, and the other two phases to `erase`.
- **When nothing follows:** one text calls `settle()`. The last of several goes to `hold`, so that it isn't typed again when its panel is hidden and shown.
- **`data-phase` is the phase,** but `whole` for a `hold` that nothing follows. `whole` has no rule in the CSS: no clock and no caret. If `loop` is turned on later, it becomes `hold`, and the cycle goes on.
- **`paused`, or a `speed` of 0 or less,** means `hold` on the server too: every letter is there, no animation is on, the caret is gone. When it is let go, a cycle holds the text for `interval` and erases it. One text just stays; with `replay` it types again the next time it comes back into view.
- **`data-reveal` is set only while the first text is being typed:** `step === 0 && phase === "type"`. In `hold` and `erase` it is absent, because `done` would switch off the clock and the cycle would stand on its first text for ever.
- **`data-paused`** goes by the same condition. While the first text is being typed it is absent: the reveal decides then, and a text that has started finishes even if it is scrolled away. Otherwise it is `pausedValue(stopped, running)`, with `running` from `useRunning(ref, stopped)`.
- **`done` in the first of several** means that its event was missed before hydration, that keyboard focus finished it, or that nothing moves here. The cycle goes on from `hold`; with reduced motion there is no clock, and it stays there. If the page hydrates that late with the cycle below the fold, `armed` follows, and the first text is typed when it is seen.
- `data-last` is `rest` on the letter where typing ends for good, which gives the caret its closing blink, and `hold` where the cycle goes on.
- Resize: nothing to do; it is inline text. Changing `speed`, `delay` or `colors` in mid-flight re-times the animations that are running, and the browser keeps their current time. Unmount: nothing is left behind. StrictMode: checked.

#### Without motion or script, off screen, paused, forced colours
- Reduced motion and forced colours: one text is there in full. Of several, a cycle shows its first text, so **the first must make sense alone**; with `loop={false}` the last is shown, as it is for everyone else. The docs say so.
- Print: the same, but a cycle that has moved on prints the text it is on, whole, and with `loop={false}` the last one.
- No script: the first text types itself and stays.
- Off screen at load: held hidden, and typed when it scrolls into view. A cycle that leaves the screen after its first text stops where it is, and goes on when it returns.
- `paused`, or `speed` 0: the current text whole, no caret, no movement, from the first render on.
- Forced colours: no animation and no caret.

#### Assistive tech and keyboard
The whole text is read at once, or all the texts joined with ", ", or `label`. Nothing is announced as it types. There is nothing to focus. A cycle needs a real `<button>` nearby that sets `paused`, with `loop={false}` too (§4.14); that button is how someone without a mouse stops it, and there is no hover behaviour to miss.

**Don't put several texts inside a link or a button.** The accessible name is all of them joined, so it differs from the words on screen, and somebody who says "click Built for you" may get nothing (WCAG 2.5.3, Label in Name). `label` can't repair that, because the words on screen keep changing. Put the cycle in the text beside the link. One text is fine there: name and text agree. Neither this effect nor Rotating Text warns about it in development, because nothing else in the library warns.

#### Edge cases
- `""` and `[]`: no text, and a caret that stands for 8 ticks and goes. `["a"]` is one text, not a cycle.
- `interval={0}`, or one that makes no sense: the text is erased as soon as it is typed. The clock of `hold` still lasts 1 ms (§4.5).
- A sentence that ends in a quotation mark or a bracket gets no pause, because the space comes after that.
- Long: 65 letters or more go faster, to stay at 3 s. It is for a sentence or two: 200 letters dropped 22% of frames on the slowed CPU.
- 320 px: one text wraps like any text, and later lines are already in place. Several wrap inside the grid cell, which keeps the tallest height.
- Right to left: word by word. A word takes as many ticks as it has letters.
- In a heading: spans only, so valid. In a link or button: one text only (see above). A link's underline is drawn by the link, in the link's colour, so it is there from the start, also under letters still to come. Nothing inside the link can hide it; it reads as the line being typed on. Take the underline off the link if that is not wanted.
- Scrolling panel: contained. Several on a page: independent.
- Put a cycle at the end of a line: it keeps the widest text's width.

#### Cost
Three texts cycling: 60 frames a second, at most 1% of frames over 20 ms, 4 layouts and 60 style recalculations a second, 212 ms/s of main-thread time on a quiet machine. One text replayed without a break took 450 ms/s. The layouts come from the new text being mounted, not from each frame.

It costs more than Aurora on the main thread, because each letter's colour is animated there. One text costs this for under four seconds and then nothing. A cycle types for about a third of its time.

#### Tests
Unit, after the shared contract (§8.2) with several texts and `continuous: "after-first"`. Call `setAnimations` before rendering, or the first text is done at mount (§9.2):
- The full string is in `sr-only` once, and the visible copy spells it exactly. `label` replaces the first.
- `animationend` on the clock moves type, erase, type. The same event from a letter doesn't.
- `paused` shows the text whole, from the first render and in mid-erase, and `hold` follows it.
- From the second text on, `data-paused` is absent in view and `""` off screen and in a hidden tab.
- With `getAnimations()` empty at mount, several texts give `data-phase="hold"` and no `data-reveal`. Reported off screen after that: `data-phase="type"` and `data-reveal="armed"`.
- `loop={false}` keeps its last text ready, and stops on it with `data-phase="whole"`. `loop` turned on after that makes it `hold`.
- `interval={0}`: the clock of `hold` is `0.001s`.
- "Version 0.2.0 is out. Get it" pauses once, after `out.`
- One colour in `colors` is used twice.
- A new `text` starts again.
- `speed={2}` halves the tick, for a short text and for one of 200 letters.
- `replay` with one text: armed again after leaving the screen, also after a pause. With several it changes nothing.
- An accented letter is one piece, and a word with an emoji in it is one piece. Arabic goes by word.

Real browser:
1. Sample the neighbours' positions for a whole cycle and expect no change.
2. Below the fold, nothing at all is running until it is scrolled into view. Then the closing blink comes last.
3. Pause at any moment: every letter is opaque and nothing runs. With reduced motion, `loop={false}` shows its last text, copied once.
4. Hydrate a cycle after its first text has ended: it goes on to the second. The same below the fold: the first is typed when it is scrolled to.
5. On a right-to-left page, the last text of `loop={false}` lies where it is typed.

#### Examples and docs
Usage:

```tsx
export function Headline() {
  return (
    <h1>
      <Typewriter text="Light that moves, then holds still." />
    </h1>
  );
}
```

- `typewriter-headline`, **"Headline"**: one text in heading type.
- `typewriter-several-texts`, **"Several texts"**: `Glowyx is for {…}` with three texts and a pause button.

Note "Playing it again": "One text plays once. Give the component a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `delay` or lower `speed`, keep the whole under five seconds: what moves for longer needs a way to stop it."

Accessibility: "Screen readers get the whole text at once, or your `label`, and are not interrupted while it types. If you pass several texts, give people a button that sets `paused`, and don't put them inside a link or a button: its name would not match the words on screen."
Motion: "With reduced motion, the text is simply there. A cycle shows only its first text, so make sure that one stands on its own; with `loop={false}` the last one is shown. `paused` shows the current text whole."

#### Not chosen
Tried:
- Hiding letters with opacity: a late Largest Contentful Paint.
- One keyframe name for both phases: the cycle stuck after the first erase.
- One navy light for caret and letters: in light mode it could not be told from ink.
- Coral blending into cobalt: two mauve letters behind the caret at every moment. In one step there are none.
- `paused` as a freeze: half a word on the page, or nothing at all when it was set from the start.

Ruled out without building:
- Inserting letters one by one from script: moves the page, and is invisible or flashes before hydration.
- One caret element moved by script: needs layout reads on every letter.
- `Intl.Segmenter` for letters: the server's version and the browser's can differ, which breaks hydration.
- A caret that blinks for ever: it is a loop that needs a pause button.

### 6.5 Count Up (`count-up`)

#### Purpose
A number whose places light up as it counts, each cooling to the text colour as it settles. For stat cards and the big number on a landing page.

#### Props

```ts
export interface CountUpOwnProps {
  /** The number to count to. It ends on exactly this, as the formatter writes it. */
  value: number;
  /** The number to start from. Default `0`. With more digits than `value`, it starts at the largest number that fits. */
  from?: number | undefined;
  /** How to write the number: `Intl.NumberFormat` options, such as a currency. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language to write it in. Default: the visitor's own, after "en-US" on the server and during hydration. */
  locale?: Intl.LocalesArgument | undefined;
  /** Seconds the count takes. Default `1.4`. */
  duration?: number | undefined;
  /** The light of the number while it counts. Default: the theme's cobalt, deepened to stay readable. */
  color?: string | undefined;
  /** Seconds to wait before counting. Default `0`. */
  delay?: number | undefined;
  /** Count again, from `from`, each time the number comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type CountUpProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  CountUpOwnProps;
```

Root: `<span>`. No parts, no `children`.

- `value`, `from`: the count. When `value` changes later, it counts on from the number on screen, not from `from`.
- `format`, `locale`: the same two props, with the same types, as the charts. Prefixes and suffixes are the formatter's work (`style: "currency"`, `style: "unit"`, `notation: "compact"`); anything else goes beside the component.
- `duration`, `delay`: to match neighbours. `replay`: as on every effect that plays once.
- `color`: one light, not two, because a number has to be read while it runs.

#### Structure and values

Count Up does not format in-between numbers. It formats `value` once, and the in-between rows fill **that number's own digit places**. The format, the width and the last row are always the final ones, and it ends on exactly what `Intl` wrote.

- `duration` and `delay` go through `safeSeconds` first. The colour is `deepen(cobalt, 90)` unless `color` is set.
- Rows: 4 lead rows on the starting number, then `max(1, round(duration * 1000 / 33))` rows, **33 ms** each. At 1.4 s that is 4 + 42 rows, 1.518 s.
- Row `r` shows `round(start + (target - start) * e)`, with `t = max(0, r - 4) / max(1, count - 1)` and `e = 1 - (1 - t²)³`. It starts slowly, runs, and slows into the end.
- A place not reached yet shows a faint `0` (or its separator) at opacity .22. It lights up when the count gets there. The ones place and all fraction digits are lit from the start.
- When a place has reached its final glyph for good, the reel ends one row later and the digit cools over .6 s, ease-out. The left places cool first and the ones last. **A comma or point cools with the digit to its right**, so the number cools in one piece. When that digit never changes, nor does the comma: from 12,480 to 12,490 only the last two digits light up.
- Currency, percent, unit and sign are plain text throughout.
- Digits are `tabular-nums` and the root is `whitespace-nowrap`.

33 ms and not 1000/30: rows that ended exactly on a display frame tore between columns in 13 of 638 frames. At 33 ms, none did.

```html
<span data-glowyx-count-up class="glowyx relative whitespace-nowrap tabular-nums" style="color, rows: 46, delay">
  <span class="glowyx sr-only select-none">$12,480</span>
  <span aria-hidden="true" dir="ltr">
    <span>$</span>
    <span dir="ltr" class="glowyx [unicode-bidi:isolate-override]">
      <span data-count-up-cell data-unlit="0" style="settle: …; blank: …">1<span data-count-up-reel data-reel="…"></span></span>
      …
```

`data-reel` has one glyph per row, joined with line breaks. `blank` is how many rows the place stays unlit; `settle` is the row from which it never changes again.

```css
@keyframes glowyx-count-up-ink{0%{color:color-mix(in srgb,currentColor .2%,transparent);animation-timing-function:step-end}.01%{color:var(--glowyx-count-up-color)}}
@keyframes glowyx-count-up-lit{from,to{visibility:visible}}
@keyframes glowyx-count-up-unlit{from,to{visibility:visible;opacity:.22}}
@keyframes glowyx-count-up-reel{from{transform:translateY(0)}to{transform:translateY(-100%)}}
[data-glowyx-count-up] [data-count-up-cell]{position:relative}
[data-glowyx-count-up] [data-count-up-reel],[data-glowyx-count-up] [data-count-up-cell]::after{position:absolute;left:0;right:0;display:flex;justify-content:center;top:50%;height:1.2em;margin-top:-.6em;overflow-x:visible;overflow-y:clip;line-height:1.2;white-space:pre;letter-spacing:0;text-align:center;text-indent:0;color:var(--glowyx-count-up-color);visibility:hidden}
[data-glowyx-count-up] [data-count-up-reel]::before{content:attr(data-reel);display:block;height:calc(var(--glowyx-count-up-rows) * 1.2em)}
[data-glowyx-count-up] [data-count-up-cell]::after{content:attr(data-unlit)}
@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none){[data-glowyx-count-up] [data-count-up-cell]{animation:glowyx-count-up-ink .6s ease-out calc(var(--glowyx-count-up-delay) + var(--glowyx-count-up-settle) * 33ms) backwards}
[data-glowyx-count-up] [data-count-up-reel]{animation:glowyx-count-up-lit calc(var(--glowyx-count-up-rows) * 33ms) linear var(--glowyx-count-up-delay) backwards}
[data-glowyx-count-up] [data-count-up-reel]::before{animation:glowyx-count-up-reel calc(var(--glowyx-count-up-rows) * 33ms) steps(var(--glowyx-count-up-rows)) var(--glowyx-count-up-delay) both}
[data-glowyx-count-up] [data-count-up-cell]::after{animation:glowyx-count-up-unlit 1ms linear calc(var(--glowyx-count-up-delay) + var(--glowyx-count-up-blank) * 33ms) backwards}
[data-glowyx-count-up][data-reveal=armed] *,[data-glowyx-count-up][data-reveal=armed] *::before,[data-glowyx-count-up][data-reveal=armed] *::after,[data-glowyx-count-up][data-reveal=done] *,[data-glowyx-count-up][data-reveal=done] *::before,[data-glowyx-count-up][data-reveal=done] *::after{animation:none!important}
[data-glowyx-count-up][data-reveal=armed] [data-count-up-cell]{color:color-mix(in srgb,currentColor .2%,transparent)}
}
```

The window is as wide as its place, and a wider glyph stands out evenly on both sides: it clips above and below only. A window wider than its place would make the page scroll sideways when large type ends at a phone's margin. `top: 50%` and a negative margin centre it, so it fits any font.

The plan. `count` is `max(1, round(duration * 1000 / 33))`, and a cell without a `column` never changes: it gets no reel and no `data-count-up-cell`.

```ts
/** Rows the starting number holds for. */
const hold = 4;

/** One count: what it goes to, where it starts, and whether it was already counting. */
interface Span {
  value: number;
  from: number;
  moving: boolean;
}

interface Plan {
  cells: Cell[];
  /** The number shown in each row. */
  numbers: number[];
}

interface Cell {
  key: string;
  text: string;
  /** One of the digits, or a sign between them. */
  core: boolean;
  /** What this place shows in each row. Missing when it never changes. */
  column?: string[] | undefined;
  /** Shown faintly until the place lights up. */
  unlit?: string | undefined;
  /** Rows before it lights up, and rows before it reaches its final glyph. */
  blank: number;
  settle: number;
}

/**
 * The number as `Intl` writes it, a cell for each glyph. The rows in between fill the final
 * number's own places, so the format, the width and the last row are always the final ones.
 */
function plan({ value, from, moving }: Span, count: number, formatter: Intl.NumberFormat): Plan {
  const { locale, numberingSystem } = formatter.resolvedOptions();
  const one = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
  const digits = Array.from({ length: 10 }, (_, d) => one.format(d));

  const seen: Record<string, number> = {};
  const glyphs = formatter.formatToParts(value).flatMap(({ type, value: text }) =>
    Array.from(text, (glyph) => ({ type, text: glyph })),
  );
  const isMark = (type: string) => type === "group" || type === "decimal";
  const isDigit = (type: string) => type === "integer" || type === "fraction";
  const places = glyphs.filter((g) => isDigit(g.type)).length;
  const fraction = glyphs.filter((g) => g.type === "fraction").length;
  const target = Number(glyphs.filter((g) => isDigit(g.type)).map((g) => digits.indexOf(g.text)).join(""));

  // Nothing to count: zero, no digits at all, no change, or too many digits to count in.
  const still = !target || target > Number.MAX_SAFE_INTEGER || from === value;
  const sameSign = Number.isFinite(from) && Math.sign(from) === Math.sign(value);
  const start = still || !sameSign ? 0 : Math.min(Math.round((target * from) / value), 10 ** places - 1);
  // A count that was already going keeps going: no hold, and no slow start.
  const lead = moving ? 0 : hold;
  const amounts = Array.from({ length: lead + count }, (_, row) => {
    const t = Math.max(0, row - lead) / Math.max(1, count - 1);
    const eased = 1 - (1 - (moving ? t : t * t)) ** 3;
    return row === lead + count - 1 ? target : Math.round(start + (target - start) * eased);
  });
  const table = amounts.map((amount) => String(amount).padStart(places, "0"));
  const final = table[table.length - 1] ?? "";

  let place = 0;
  const cells = glyphs.map(({ type, text }): Cell => {
    const digit = isDigit(type);
    // Digits are counted from the right, so a change of language keeps each one's element.
    const name = digit ? `digit-${places - place}` : type;
    seen[name] = (seen[name] ?? 0) + 1;
    const plain: Cell = { key: `${name}:${seen[name]}`, text, core: digit || isMark(type), blank: 0, settle: 0 };
    const at = digit ? place++ : place;
    if (still || !(digit || isMark(type))) return plain;

    const reached = (row: string) => Number(row.slice(0, digit ? at + 1 : at)) > 0;
    // Always lit: the ones place, a fraction with its point, and the zeros that a format puts in front.
    const always = type === "decimal" || (digit && places - at <= fraction + 1) || !reached(final);
    const lit = (row: string) => always || reached(row);
    const column = table.map((row) => (lit(row) ? (digit ? (digits[Number(row[at])] ?? "") : text) : ""));
    let settle = column.length;
    while (settle > 0 && column[settle - 1] === text) settle--;
    return {
      ...plain,
      settle,
      column,
      blank: column.filter((glyph) => glyph === "").length,
      unlit: column[0] === "" ? (digit ? digits[0] : text) : undefined,
    };
  });
  // A sign between digits cools with the digit after it, so the number cools in one piece.
  for (let i = cells.length - 2; i >= 0; i--) {
    const [sign, next] = [cells[i], cells[i + 1]];
    if (sign?.column && next && !/^digit/.test(sign.key)) sign.settle = Math.max(sign.settle, next.settle);
  }
  return {
    // What never changes gets no reel, a sign between digits that stay the same included.
    cells: cells.map((c) => (c.settle > 0 ? c : { ...c, column: undefined, unlit: undefined })),
    numbers: amounts.map((amount) => (still ? value : (value * amount) / target)),
  };
}
```

A cell's reel prints `column` up to the row after `settle`, then empty lines, so that no frame falls between the reel and the text.

#### Behaviour

- The plan is pure and memoised. It uses `formatToParts`, and reads the ten digits from the formatter's own numbering system, so Arabic-Indic digits count in Arabic-Indic digits.
- State: `{ value, from, moving }`. The visible copy is keyed by `from>value`, so it is a new element and starts from zero. That key is also the reveal's `subject`.
- **A new `value` counts on from the number on screen.** An effect finds the running `glowyx-count-up-reel` animation and works out its row: `row = Math.floor((Number(reel?.currentTime) - delay * 1000) / 33)`. The delay is taken off because `currentTime` counts it too; it is 0 for a count that was moving. No layout is read. The old copy stays on screen until the effect has set the new state:

| Row | The new count starts from | `moving` |
|---|---|---|
| 1 or more, but not the last | `numbers[row]` | `true` |
| 0 or less: it hadn't begun | `numbers[0]` | as it was, so its hold and its delay start again unless it was moving |
| the last, or no animation | the old value | `false` |

- **While the reveal is `armed`, the state is `{ value, from, moving: false }` from the props,** set during render. So `replay` counts from `from` each time, also after `value` has changed, and a number that was never seen starts from `from` as well.
- A count that was already going has no hold, no `delay` and no slow start: `e = 1 - (1 - t)³`. With the hold, a value that changes every 100 ms would never have moved. The hidden copy for screen readers changes at once.
- `format` is compared by its JSON, and the formatter is made from that JSON, so an inline object doesn't restart anything and no dependency is left out.
- Digits are keyed from the right. When hydration switches the locale, each digit keeps its element and its animation goes on.
- `settle()` is called at the `animationend` of the digit that settles last.
- The digits sit in one `dir="ltr"` `isolate-override` run, so their positioned reels can't reverse them. Sign and currency stay outside, where the language puts them. The visible copy gets `dir="ltr"` unless the text matches `/[\u0590-\u08ff\u200f\ufb1d-\ufdff\ufe70-\ufeff]/`. That is §4.7's test for right to left with U+200F in it, the invisible mark that `Intl` writes in Arabic and Hebrew.
- Resize and unmount: nothing to do. StrictMode: checked.

#### Without motion or script, off screen, paused, forced colours
Reduced motion, forced colours and print: the final number, plain. No script: it counts at first paint, in `en-US` unless `locale` is set. Off screen at load: held hidden, and counted when seen. There is no `paused`: it is over in 2.1 s.

#### Assistive tech and keyboard
Only the final number is read, as the formatter writes it. Changes of `value` are not announced. If a change matters, the page needs its own `role="status"`. Nothing to focus.

#### Edge cases
- `0`, `NaN`, infinities, and `from` equal to `value`: shown at once.
- Negative: `-42` counts from 0 with its sign in place. If `from` and `value` have opposite signs, it starts from 0.
- `from` with more digits than `value`: starts at the largest number that fits. `value={5} from={100}` counts from 9 to 5. Worth a line in the docs.
- `duration={0}`: the lead rows, then the number.
- Very large: when its digits, read as one whole number, come to more than 9,007,199,254,740,991, it is shown at once.
- Zeros that the format puts in front (`minimumIntegerDigits`) are lit from the start, so counting down leaves no hole where they stand.
- Compact and rounded formats count what is written: 12,400 as "12K" counts to 12.
- Never wraps: at 320 px a long number needs a smaller type size from its container.
- Right to left: Arabic-Indic digits and `ar` currencies come out in the right order in all three engines.
- In a heading, link, button, scrolling panel, or a grid of cards: works, and each is independent.
- Very large type: at 100 px, 11,178 px² change brightness by .1 or more in one step, against WCAG's flash limit of 21,824. That grows with the square of the size, so it passes on area up to about 140 px. Above that, measure it.

#### Cost
Replayed every 1.5 s: 60 frames a second, none over 20 ms, 4 layouts and 60 style recalculations a second, 324 ms/s of main-thread time. In use it runs once and then costs nothing.

#### Tests
Unit, after the shared contract (§8.2):
- The visible text equals `new Intl.NumberFormat(locale, format).format(value)` for a table of values, currencies and locales.
- Every reel's last non-empty row is its final glyph, also from 500 to 5 with `minimumIntegerDigits: 3`.
- 0, `NaN`, equal values and 1.5e21 have no reel.
- A new `value` starts from the old one, from the running row in mid-count, and from `from` when the number was never seen. For mid-count, `setAnimations([{ animationName: "glowyx-count-up-reel", currentTime: 830 }])`. With `delay={1}`, a `currentTime` of 1830 gives the same row.
- A `value` that changes during the delay keeps the starting number and the delay.
- With `replay`, a number that has changed and left the screen starts from `from` again.
- A comma has the `settle` of the digit after it. From 12,480 to 12,490 it has no reel.
- The server's HTML uses `en-US`.

Real browser:
1. Record real frames (a screencast, not seeked pictures) and check that no glyph sits between rows and no frame shows a number out of order.
2. Hydrate with a `de-DE` visitor and expect `12.480,50 $` with no restart and no hydration warning.
3. Change `value` five times in mid-count, upwards and down, and expect the first row of the new count to be exactly the number that was showing.
4. At 40 px type and a margin of 16 px, the page is 320 px wide and doesn't scroll sideways.

#### Examples and docs
Usage:

```tsx
export function Revenue() {
  return (
    <p>
      <CountUp value={12480} format={{ style: "currency", currency: "USD" }} /> this month
    </p>
  );
}
```

- `count-up-big-number`, **"Big number"**: one value in display type.
- `count-up-stat-cards`, **"Stat cards"**: a currency, a percentage and a compact number, one with an explicit `locale`.
- The note "Playing it again" (§7).

Accessibility: "Screen readers get only the final number, written for the reader's own language."
Motion: "It counts once, when it is first seen, and again from the number on screen when `value` changes. With reduced motion, the number is simply there."

#### Not chosen
Tried:
- Ease-out from the first frame: it reached four digits in 150 ms, and there was no count to see.
- Rows of 1000/30 ms: they tore between columns.
- `transform` with `clip-path`: glyphs a whole row out in Chromium.
- Starting a changed value from the old target: the number leapt there first.
- Black separators in a lit number: they looked like something forgotten.

Ruled out without building:
- Formatting each in-between number: the width and the separators jump.
- Counting in state on every frame: a React render per frame, and nothing before hydration.
- Rolling odometer digits: a known look, and hard to read at speed.
- `@property` counters: no locale formatting.

### 6.6 Scramble Text (`scramble-text`)

#### Purpose
Text that comes through as static and resolves into words. For a headline with some mystery, or a short status that changes.

#### Props

```ts
export interface ScrambleTextOwnProps {
  /** The text to resolve: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /** Characters to draw the noise from. Default: `+ × −`, and `· :` for narrow letters. */
  characters?: string | undefined;
  /** Two lights: the noise as it resolves, and the one a letter cools from. Default: the theme's coral and cobalt. */
  colors?: readonly string[] | undefined;
  /** Seconds each letter flickers before it resolves. Default `0.18`. */
  duration?: number | undefined;
  /** Seconds between one letter and the next. Default `0.022`, less in texts of more than 109 letters. */
  stagger?: number | undefined;
  /** Seconds to wait before the first letter. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the text comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type ScrambleTextProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  ScrambleTextOwnProps;
```

Root: `<span>`. `children` is `TextChildren`: strings and numbers, no elements.

- `characters`: the one thing that changes its character. `"01"` is a different effect.
- `duration`, `stagger`, `delay`, `replay`: the same names and units as Split Text.
- `colors`: the static, then the letters.

#### Structure and values

- `duration`, `stagger` and `delay` go through `safeSeconds` first. The colours are `pickColors(colors, [coral, deepen(cobalt, 90)])`.
- From the first frame, every letter's place holds one still mark in cobalt at opacity .45. The headline's shape is there at once.
- Letter `i` starts at `delay + .08 + i * stagger + jitter` seconds. The jitter is 0 to .159 s from a fixed hash of `i`, so the front is ragged and the server and browser agree.
- It then shows 3 bright marks in raw coral, in `steps(3)` over .18 s, 60 ms each. No mark follows itself, unless `characters` is a single one.
- The letter lands in cobalt and cools for `min(.6s, max(.24s, 20 * stagger))`: .44 s at the default, and .24 s with `stagger={0}`, when all letters land at once. It starts .1 ms before the last mark ends, so that no frame can fall between the two.
- `stagger` is `min(.022, 2.4 / letters)` by default, so long text stays under 3 s before cooling.
- Marks: `+×−`, and `·:` for narrow letters. They are signs, not letters, so the noise never spells anything, and they are few, so it reads as a field of points and crosses rather than a sum or a swear word.
- A piece that is a whole word (emoji, Arabic) shows `ceil(length * .6)` marks.
- Spaces are left alone.

"Clear signal, out of the static" (26 letters without spaces) has its last letter at .96 s and is cool at 1.4 s.

```html
<span data-glowyx-scramble-text class="glowyx relative" style="front, light, duration, stagger">
  <span class="glowyx sr-only select-none">Hi</span>
  <span aria-hidden="true" dir="ltr">
    <span data-scramble-text-cell data-still="+" style="at: 0.153s">H<span data-scramble-text-noise data-noise="×⏎−⏎+"></span></span>
    …
```

The letter itself is in the flow from the start, so its place is exact. The marks lie over it.

```css
@keyframes glowyx-scramble-text-ink{0%{color:color-mix(in srgb,currentColor .2%,transparent);animation-timing-function:step-end}.01%{color:var(--glowyx-scramble-text-light)}}
@keyframes glowyx-scramble-text-still{from,to{visibility:visible;opacity:.45}}
@keyframes glowyx-scramble-text-lit{from,to{visibility:visible}}
@keyframes glowyx-scramble-text-noise{from{transform:translateY(0)}to{transform:translateY(-100%)}}
[data-glowyx-scramble-text] [data-scramble-text-cell]{position:relative}
[data-glowyx-scramble-text] [data-scramble-text-noise],[data-glowyx-scramble-text] [data-scramble-text-cell]::after{position:absolute;left:0;right:0;display:flex;justify-content:center;top:50%;height:1.2em;margin-top:-.6em;overflow-x:visible;overflow-y:clip;line-height:1.2;white-space:pre;letter-spacing:0;text-align:center;text-indent:0;color:var(--glowyx-scramble-text-front);visibility:hidden}
[data-glowyx-scramble-text] [data-scramble-text-cell]::after{content:attr(data-still);color:var(--glowyx-scramble-text-light)}
[data-glowyx-scramble-text] [data-scramble-text-noise]::before{content:attr(data-noise);display:block;height:3.6em}
@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none){[data-glowyx-scramble-text] [data-scramble-text-cell]{animation:glowyx-scramble-text-ink min(.6s,max(.24s,20 * var(--glowyx-scramble-text-stagger))) ease-out calc(var(--glowyx-scramble-text-at) + var(--glowyx-scramble-text-duration) - .1ms) backwards}
[data-glowyx-scramble-text] [data-scramble-text-cell]::after{animation:glowyx-scramble-text-still 1ms linear var(--glowyx-scramble-text-at) backwards}
[data-glowyx-scramble-text] [data-scramble-text-noise]{animation:glowyx-scramble-text-lit var(--glowyx-scramble-text-duration) linear var(--glowyx-scramble-text-at)}
[data-glowyx-scramble-text] [data-scramble-text-noise]::before{animation:glowyx-scramble-text-noise var(--glowyx-scramble-text-duration) steps(3) var(--glowyx-scramble-text-at) both}
[data-glowyx-scramble-text][data-reveal=armed] *,[data-glowyx-scramble-text][data-reveal=armed] *::before,[data-glowyx-scramble-text][data-reveal=armed] *::after,[data-glowyx-scramble-text][data-reveal=done] *,[data-glowyx-scramble-text][data-reveal=done] *::before,[data-glowyx-scramble-text][data-reveal=done] *::after{animation:none!important}
[data-glowyx-scramble-text][data-reveal=armed] [data-scramble-text-cell]{color:color-mix(in srgb,currentColor .2%,transparent)}
[data-glowyx-scramble-text][data-reveal=armed] [data-scramble-text-cell]::after{visibility:visible;opacity:.45}
}
```

The hash and the marks. The first of the four marks is the still one, the other three are the noise:

```ts
const wide = "+×−";
const narrow = "·:";
const isNarrow = /^[ijlftrIJ1.,:;'’!|()[\]]$/;

/** The same number for the same place, on the server and in every browser. */
function scatter(i: number, k: number): number {
  let x = Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return (x ^ (x >>> 16)) >>> 0;
}

function marks(letter: string, i: number, characters: string | undefined): string[] {
  const from = Array.from(characters || (isNarrow.test(letter) ? narrow : wide));
  // A piece that is a whole word gets a mark for about every other letter.
  const length = Math.max(1, Math.ceil(Array.from(letter).length * 0.6));
  return [0, 1, 2, 3].map((row) =>
    Array.from({ length }, (_, j) => from[(scatter(i + j, 0) + row) % from.length]).join(""),
  );
}
```

The jitter of letter `i` is `(scatter(i, 9) % 160) / 1000` seconds.

#### Behaviour
- `scatter(i, k)` is an integer hash. No `Math.random`, no clock.
- All timing is in CSS from the server's HTML. The only state is the reveal's.
- The text is the reveal's `subject`, `useReveal(ref, { replay, subject: text })`, and the key of the visible copy. New text is a new element, and scrambles in from marks at once. It does not morph from the old text.
- `settle()` is called at the end of `ink` on the letter that starts last, which jitter means is not always the last letter.
- A re-render with the same text restarts nothing. Resize and unmount: nothing to do. StrictMode: checked.

#### Without motion or script, off screen, paused, forced colours
Reduced motion, forced colours and print: the plain text. No script: plays at first paint. Off screen at load: the still marks wait, and it plays when seen. No `paused`: it ends by itself.

#### Assistive tech and keyboard
The real text is read, never the marks. New text isn't announced; a status that matters goes in a `role="status"` element around it. Nothing to focus.

**Flashing:** a letter's place goes through at most five states, so it can flash at most twice. That is under WCAG 2.3.1's three by construction, at any size. In light mode raw coral does count as a saturated red (R is 82% of R + G + B in linear light, against a limit of 80%; 71% in dark), so it is the number of flashes that keeps this safe, not the colour. Don't raise the three marks. A caller who sets a long `duration` slows it down; the count stays the same.

#### Edge cases
- Empty: an empty root. A number: its text.
- Long: 200 letters take 2.8 s, plus cooling, and drop frames on a slow machine. Advise a sentence.
- 320 px: wraps like plain text, because letters are inline and marks take no room.
- Right to left: word by word, joined and in order in all three engines.
- Changing text changes the width, as any text would. For a status beside other things, give it a fixed width.
- In a heading, link, button or scrolling panel: works.
- `characters=""` falls back to the default signs.

#### Cost
Replayed every 1.5 s, on the slowed CPU: 0 to 12% of frames over 20 ms, 13 layouts and 44 style recalculations a second, 455 to 749 ms/s of main-thread time. 200 letters: 60% of frames over 20 ms.

It is the most expensive text effect: two strips and a colour for each letter. It runs once, for under two seconds. It is not for paragraphs, and the docs say so.

#### Tests
Unit, after the shared contract (§8.2):
- The visible `textContent` is exactly the text.
- The same input gives the same HTML twice, for the server and the client.
- Marks come only from `characters`, and none follows itself where there is another.
- Arabic goes by word.
- New text gives new cells, and plays also after `done`.
- `stagger={0}` starts every letter within its jitter, and `NaN` counts as 0.

Real browser:
1. Sample the neighbours and the root's box from first paint to the end, and expect no change.
2. Select all and expect the text once, with no marks.
3. Large type at a phone's margin makes no sideways scroll, as for Count Up.

#### Examples and docs
Usage:

```tsx
export function Headline() {
  return (
    <h1>
      <ScrambleText>Clear signal, out of the static</ScrambleText>
    </h1>
  );
}
```

- `scramble-text-headline`, **"Headline"**: one line of display type.
- `scramble-text-changing-status`, **"Changing status"**: a button that moves "Building" to "Deployed", with `role="status"` around it.

Notes: "Playing it again" (§7), and "Length": "Use it for a headline or a short status, not for paragraphs: it is the most expensive of the text effects."

Accessibility: "Screen readers get the real text and never the noise. No letter flashes more than twice."
Motion: "It plays once, when it is first seen. With reduced motion, the text is simply there."

#### Not chosen
Tried:
- Letters of the text as noise: they read as false words.
- `%` and `≠` as marks: they overlapped their neighbours.
- Nine different marks: a sum, or a swear word in a comic.
- A lead of .2 s and a gap of .028 s: felt as a wait on a second visit.

Ruled out without building:
- Random marks from script: a hydration mismatch, or nothing until hydration.
- `inline-block` letters: they break words across lines and drop kerning.
- Endless flicker until each letter's turn: too many flashes, and tiring.

### 6.7 Shimmer Text (`shimmer-text`)

#### Purpose
Muted text with a light that crosses it, rests, and crosses again. For "Working on it" while something loads, and for a quiet line that should catch the eye.

#### Props

```ts
export interface ShimmerTextOwnProps {
  /** Two colours: the body of the light, and its front edge. Default: the theme's cobalt and coral, deepened to stay readable. */
  colors?: readonly string[] | undefined;
  /** Seconds per cycle: the light crosses, then rests. A bigger number is slower. Default `3.2`. */
  duration?: number | undefined;
  /** Put the light out until it is `false` again. Default `false`. */
  paused?: boolean | undefined;
}

export type ShimmerTextProps = Omit<useRender.ComponentProps<"span">, "ref"> &
  ShimmerTextOwnProps;
```

Root: `<span>`. `children`: any inline content, like Gradient Text.

- `colors`: the body of the light, then its front edge.
- `duration`: seconds per cycle. A bigger number is slower, so it is not called `speed` (§4.1).
- `paused`: it never ends by itself.

The resting colour is not a prop. It is the text colour: `className="text-foreground"` changes it.

#### Structure and values

- The text rests in `muted-foreground`. A band 4.35em wide, slanted at 105deg, crosses in reading order. Right to left, the slant and the order of the colours are mirrored.
- **One light with a direction.** From its tail to its front: the resting colour at -2.6em, rising to cobalt at +.6em, coral from +1.2em to +1.7em, and the resting colour again at +1.75em. The front is a crisp edge; behind it the light fades out over 3.2em.
- The colours are `pickColors(colors, [deepen(cobalt, 90), deepen(coral, 68)])`, because this loops and so must pass 4.5:1 all the time. Between the two colours the blend is lighter than either: with coral at 70 it falls to 4.49:1 on `muted` in light mode.
- Below about 16 px one or two coral letters can look like an error. The docs' status example passes one colour, `colors={["var(--primary)"]}`.
- A cycle is 3.2 s. The light crosses in the first 60% (1.92 s) with `cubic-bezier(.45, 0, .55, 1)`, then rests for 1.28 s.
- At rest the band is parked outside the text. The `7em` in the background size is what makes room for it.

Classes on the root:

```
glowyx -mx-[0.22em] px-[0.22em] py-[0.15em] text-muted-foreground [-webkit-text-fill-color:transparent]
bg-[linear-gradient(var(--glowyx-shimmer-text-angle,105deg),currentColor_calc(50%_-_2.6em),var(--glowyx-shimmer-text-body)_calc(50%_+_0.6em),
  var(--glowyx-shimmer-text-edge)_calc(50%_+_1.2em),var(--glowyx-shimmer-text-edge)_calc(50%_+_1.7em),currentColor_calc(50%_+_1.75em))]
bg-[length:calc(200%_+_7em)_100%] bg-[position:var(--glowyx-shimmer-text-from,100%)_0] bg-clip-text bg-no-repeat
rtl:[--glowyx-shimmer-text-angle:-105deg] rtl:[--glowyx-shimmer-text-from:0%] rtl:[--glowyx-shimmer-text-to:100%]
selection:[-webkit-text-fill-color:currentColor]
forced-colors:bg-none forced-colors:[-webkit-text-fill-color:currentColor]
print:bg-none print:[-webkit-text-fill-color:currentColor]
```

The gradient is one class without spaces; it is broken here to fit. The text is made transparent with `-webkit-text-fill-color`, so `currentColor` still works in the gradient. A clipped background ends at the box, so the box is larger than the text, as in Gradient Text (§5.2): .22em at the sides, taken back by the margin, for a slanted letter that leans out, and .15em above and below for the tails of "g" and "y" in a tight line height. That one has no margin beside it, so a whole heading made with `render` is .3em taller.

```css
@keyframes glowyx-shimmer-text-sweep{0%{background-position:var(--glowyx-shimmer-text-from,100%) 0}60%,100%{background-position:var(--glowyx-shimmer-text-to,0%) 0}}
@media screen and (prefers-reduced-motion: no-preference){[data-glowyx-shimmer-text]{animation:glowyx-shimmer-text-sweep var(--glowyx-shimmer-text-duration) cubic-bezier(.45,0,.55,1) infinite}
}
[data-glowyx-shimmer-text][data-paused]{animation-play-state:paused}
[data-glowyx-shimmer-text][data-paused=asked]{animation:none}
```

#### Behaviour
CSS only. The one piece of script is `useRunning(ref, paused)`, which gives `data-paused` through `pausedValue(paused, running)`. The server renders it paused, as Aurora is, so it starts after hydration. Props change in place without a restart, except `duration`, where the light jumps to its new place in the cycle. A `duration` of 0, or one that makes no sense, leaves the light out (§4.1). Resize: sizes are percentages and em. Nothing to clean up.

#### Without motion or script, off screen, paused, forced colours
Reduced motion and no script: muted text, evenly coloured, with the light parked outside. Off screen or in a hidden tab, the light holds where it is. `paused`: the light goes out, so no word stays half lit, and starts again from the beginning when it is let go. Forced colours: plain system text colour. Print: plain text in its resting colour, muted unless a class or `style` sets another.

#### Assistive tech and keyboard
It is plain text with nothing hidden and nothing repeated. It says nothing about progress: for a real loading state, put it in a `role="status"` element. People need a way to stop it if it stays for more than five seconds beside other content: a Pause button setting `paused`, or its own removal when the work is done.

#### Edge cases
- Empty: nothing shows. One word: the band can be wider than the word and still reads as a pass, because its front is sharp.
- Several lines: the light goes line by line, because an inline background runs through the lines as one strip.
- An emoji loses its colours: it shows as a flat shape in the text colour, lit like the letters. A flag becomes a block in Firefox. Keep emoji outside the component; the docs say so. Bold and other inline children are lit like the rest.
- Right to left: the light crosses from right to left, as an exact mirror.
- Selected text is readable in all three engines. Chromium and Firefox show it in the browser's own selection colours; in WebKit the light still shows through.
- In a heading, link, button or scrolling panel: works. Many on a page: fine; those off screen stop.

#### Cost
60 frames a second, none over 20 ms, no layouts, 61 style recalculations a second, 73 to 153 ms/s of main-thread time.

That is more main-thread time than Aurora, because `background-position` repaints the text each frame. It drops no frames, and the only version that runs off the main thread needs a second copy of the text, which would limit `children` to plain strings.

#### Tests
Unit, after the shared contract (§8.2) with `continuous: true`:
- Children are rendered once.
- Default and custom `colors` give the right two colours, and one colour is used twice.
- The class list has `print:bg-none`, `print:[-webkit-text-fill-color:currentColor]` and both kinds of padding, and no `-my-`.

Real browser:
1. Contrast sampled over a whole cycle stays over 4.5:1 on `background`, `card` and `muted`, in both modes.
2. Inside `dir="rtl"`, `background-position-x` rises from 0% where left to right it falls from 100%.
3. "gypsy" in a tight line height, in a paragraph made with `render`, has the same painted pixels below the baseline as plain text, and an italic "f" at the end the same to its right. On an inline `span` Chromium paints the tails without the padding too.
4. Selected, and in forced colours, the text can be read. The engines manage most of that without our classes, so the unit test holds the classes.

#### Examples and docs
Usage:

```tsx
export function Status() {
  return (
    <p role="status">
      <ShimmerText>Working on it</ShimmerText>
    </p>
  );
}
```

- `shimmer-text-working-on-it`, **"Working on it"**: a small status line in one colour, with the button that ends it.
- `shimmer-text-your-own-light`, **"Your own light"**: `colors` on foreground text, with a pause button.

Note "Emoji": "Keep emoji outside the component: inside it they lose their colours and show as a flat shape."

Note "The resting colour": "It is the text colour, so `className="text-foreground"` changes it. Without Tailwind, set it in `style`."

Accessibility: "It is ordinary text. If it tells people that something is loading, put it in an element with `role="status"`."
Motion: "It stops off screen and when `paused` is set. With reduced motion or `paused`, the text rests in its muted colour."

#### Not chosen
Tried:
- A core in the full text colour with cobalt and coral on its sides: in light mode the middle of the light was the darkest part, and a short label was three colours at once.
- `animation-direction: reverse` for right to left: overruled by the effect's own rule, and it would have put the rest first and swapped the colours.

Ruled out without building:
- Two copies of the text and a moving mask: cheaper, but only for plain strings, and copying gives the text twice.

### 6.8 Rotating Text (`rotating-text`)

#### Purpose
One word at a time in the same place: a thin coral light crosses, and the next word is behind it in cobalt. For the end of a headline.

#### Props

```ts
export interface RotatingTextOwnProps {
  /** The words to show in turn. Short phrases work too. */
  words: readonly string[];
  /** Seconds each word stays before the next change begins. Default `2`. */
  interval?: number | undefined;
  /** Start again after the last word. `false` stops there. Default `true`. */
  loop?: boolean | undefined;
  /** Two lights: the beam that crosses, and the one the new word cools from. Default: the theme's coral and cobalt. */
  colors?: readonly string[] | undefined;
  /** Stay on the current word until it is `false` again. A change that has begun is finished first. Default `false`. */
  paused?: boolean | undefined;
  /** What screen readers read instead of the words joined with commas. */
  label?: string | undefined;
}

export type RotatingTextProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  RotatingTextOwnProps;
```

Root: `<span>`. No parts, no `children`.

- `words`: the content. `interval`, `loop`, `paused`, `label`, `colors`: as in Typewriter, with the same meanings.

There is no choice of transition. One idea, done once.

#### Structure and values

- The first word stands still at load. The first change comes after `interval` (2 s). A change takes .56 s, so by default a new word starts every 2.56 s.
- A beam `max(2px, .05em)` wide with a `.35em` glow, in raw coral, crosses the slot in reading order in .56 s, `cubic-bezier(.6, 0, .3, 1)`. It fades in over the first 10% and out over the last 20%.
- Behind it is the new word, in front of it the old one. Letters don't move: each word is a window that slides while its content slides back by the same amount.
- The colours are `pickColors(colors, [coral, deepen(cobalt, 90)])`. The new word is in the second, and stays lit until 45% of 1.1 s, then cools, ease-out.
- The slot is as wide as the widest word, so nothing after it moves. The beam crosses only the wider of the two words that are changing.

```html
<span data-glowyx-rotating-text class="glowyx relative inline-grid max-w-full …" style="front, light, total">
  <span class="glowyx sr-only select-none">fast, yours</span>
  <span aria-hidden="true" class="glowyx contents …">
    <span data-rotating-text-size="fast" class="glowyx invisible col-start-1 row-start-1 …"></span>   <!-- one per word -->
    <!-- only with loop={false}: <span data-rotating-text-final class="glowyx absolute inset-0 [display:none] …">yours</span> -->
    <span data-rotating-text-slot class="glowyx absolute inset-0 …">
      <span data-rotating-text-pair class="glowyx relative -mx-[0.1em] -my-[0.2em] inline-grid max-w-[calc(100%_+_0.2em)] overflow-hidden align-top …">
        <!-- sizers for the old and the new word, box-border px-[0.1em] py-[0.2em] -->
        <span data-state="out" class="glowyx absolute inset-0 overflow-hidden select-none …">
          <span data-rotating-text-hold class="glowyx absolute inset-0 box-border px-[0.1em] py-[0.2em] …"><span data-rotating-text-ink>fast</span></span>
        </span>
        <span data-state="in">…</span>
        <span data-rotating-text-beam></span>
```

The `…` in the classes is `[text-decoration:inherit]`, which carries a link's underline down to the word; on a sizer it is `min-w-0 select-none before:content-[attr(data-rotating-text-size)]`. The last word for media without motion is hidden by `[display:none]` and not by `hidden`, which the prebuilt stylesheet leaves out (§4.13). The `.1em` and `.2em` give side bearings, descenders and the glow room inside the clipping windows. The root adds `rtl:[--glowyx-rotating-text-way:-1]`, which turns the wipe round. The beam's classes:

```
glowyx pointer-events-none absolute inset-[0.1em] opacity-0 before:absolute before:inset-y-0 before:-start-px
before:w-[max(2px,0.05em)] before:rounded-full before:bg-(--glowyx-rotating-text-front)
before:shadow-[0_0_0.35em_var(--glowyx-rotating-text-front)] before:content-[''] forced-colors:hidden
```

```css
@keyframes glowyx-rotating-text-open{from{transform:translateX(calc(var(--glowyx-rotating-text-way,1) * -100%))}}
@keyframes glowyx-rotating-text-open-hold{from{transform:translateX(calc(var(--glowyx-rotating-text-way,1) * 100%))}}
@keyframes glowyx-rotating-text-close{to{transform:translateX(calc(var(--glowyx-rotating-text-way,1) * 100%))}}
@keyframes glowyx-rotating-text-close-hold{to{transform:translateX(calc(var(--glowyx-rotating-text-way,1) * -100%))}}
@keyframes glowyx-rotating-text-ink{from,45%{color:var(--glowyx-rotating-text-light)}}
@keyframes glowyx-rotating-text-beam{from{transform:translateX(0);opacity:0}10%,80%{opacity:1}to{transform:translateX(calc(var(--glowyx-rotating-text-way,1) * 100%));opacity:0}}
@keyframes glowyx-rotating-text-clock{}
[data-glowyx-rotating-text] [data-state=out]{visibility:hidden}
@media (prefers-reduced-motion: reduce),print{[data-glowyx-rotating-text] [data-rotating-text-final]{display:block}
[data-glowyx-rotating-text] [data-rotating-text-final] ~ [data-rotating-text-slot]{display:none}
}
@media screen and (prefers-reduced-motion: no-preference){[data-glowyx-rotating-text] [data-rotating-text-pair]:not([data-ended]){animation:glowyx-rotating-text-clock var(--glowyx-rotating-text-total) linear}
[data-glowyx-rotating-text] [data-state=out]{visibility:visible;animation:glowyx-rotating-text-close .56s cubic-bezier(.6,0,.3,1) forwards}
[data-glowyx-rotating-text] [data-state=out] [data-rotating-text-hold]{animation:glowyx-rotating-text-close-hold .56s cubic-bezier(.6,0,.3,1) forwards}
[data-glowyx-rotating-text] [data-state=in]{animation:glowyx-rotating-text-open .56s cubic-bezier(.6,0,.3,1)}
[data-glowyx-rotating-text] [data-state=in] [data-rotating-text-hold]{animation:glowyx-rotating-text-open-hold .56s cubic-bezier(.6,0,.3,1)}
[data-glowyx-rotating-text] [data-state=in] [data-rotating-text-ink]{animation:glowyx-rotating-text-ink 1.1s ease-out}
[data-glowyx-rotating-text] [data-rotating-text-beam]{animation:glowyx-rotating-text-beam .56s cubic-bezier(.6,0,.3,1)}
}
[data-glowyx-rotating-text][data-paused] [data-rotating-text-pair],[data-glowyx-rotating-text][data-paused]:not([data-paused=asked]) *{animation-play-state:paused!important}
```

`interval` goes through `safeSeconds` first. `--glowyx-rotating-text-total` is then, in seconds:

| Word | `total` |
|---|---|
| The first, which has no change before it | `max(.001, interval)` |
| Every other | `interval + .56` |
| The last of `loop={false}` | 1.1, until its colour has cooled |

`!important` on the paused rule is deliberate. The rules for the inner pieces are more specific, and without it a pause in mid-wipe stopped the window while the letters slid on.

#### Behaviour
- State: `{ subject, step, ended }`, reset during render when the words change. The pair is keyed by subject and step, so each change is a new element.
- The pair's own animation, `glowyx-rotating-text-clock`, is empty and `total` long. Its `animationend` (checked with `event.target === event.currentTarget`) moves the step. The change is played at the start of a step.
- When the last word's clock ends, `ended` is set, and the pair is drawn like the first word: no `data-state`, no old word, no beam. Otherwise the word would be wiped in again when its panel is hidden and shown.
- The pair has `data-ended`, and so no clock, when nothing follows and no change is shown: one word, or the last one after its end. If `loop` is turned on then, `data-ended` goes, the clock starts, and the words go on.
- `data-paused` is `pausedValue(paused, running)`, with `running` from `useRunning(ref, paused)`. The server renders it paused; the clock starts after hydration.
- `paused` stops only the pair's clock. The wipe, if one has begun, runs to its end, so whole words are left. When `paused` goes, the clock carries on.
- `colors` changes in place. A new `interval` re-times the current step. Resize: the grid does the work. Unmount: nothing left. StrictMode: checked.
- `interval={0}` changes words without a rest. It never cuts a wipe short. The first word's clock still lasts 1 ms (§4.5).

#### Without motion or script, off screen, paused, forced colours
- Reduced motion: a cycle shows its first word, still. **It must finish the sentence by itself.** With `loop={false}` the last word is shown, because it is the message.
- Print: the same, but a cycle that has moved on prints the word it is on, and with `loop={false}` the last one.
- No script: the first word.
- `paused`: a change that has begun ends first, and then everything is still.
- Off screen or in a hidden tab: everything holds, in mid-wipe too, and goes on from there.
- Forced colours: the words still change with the wipe, in system colours. The beam is hidden.

#### Assistive tech and keyboard
All the words are read once, joined with ", ". A heading reads "Build something brilliant, fast, people remember, yours". `label` replaces that when a list sounds wrong. Changes aren't announced. Nothing to focus. A Pause button is a must beside it, with `loop={false}` too: text that changes by itself has no five-second allowance (§4.14). It is an ordinary button, reached with Tab.

**Don't put it inside a link or a button.** The name would be "Built for teams, you" while the screen says "Built for you" (WCAG 2.5.3, Label in Name). `label` can't repair that. Put it in the text beside the link.

#### Edge cases
- `[]`: an empty root. One word: stands still for good.
- A phrase longer than the line wraps inside the slot, and the slot is as tall as the tallest from the start.
- Hundreds of words: each has a sizer in the DOM. It works, but nobody waits for the fortieth word.
- 320 px: no sideways scroll. Right to left: the beam crosses from right to left.
- In the middle of a sentence a short word leaves a gap, because the slot keeps its width. Put it at the end of a line.
- In a scrolling panel, several on one page: works. In a link or button: don't (see above). If somebody does, the underline is under the word.

#### Cost
60 frames a second, none over 20 ms, 1 layout and 19 style recalculations a second, 72 to 147 ms/s of main-thread time. The layout is the new word being mounted. Between changes only the cooling colour needs the main thread.

#### Tests
Unit, after the shared contract (§8.2) with `continuous: true`:
- The hidden copy has every word once, or `label`.
- `animationend` on the pair moves on and wraps round.
- `total` is `2s` for the first word and `2.56s` after it. With `interval={0}` it is `0.001s`, then `0.56s`.
- `loop={false}` keeps its last word ready and stops on it: after the last clock there is no `data-state` and no beam. `loop` turned on after that goes on to the first word.
- One word never has a `data-state` or a clock.
- New `words` start at the first.
- The old word is `select-none`.

Real browser:
1. The text after the slot doesn't move for a whole cycle.
2. Pause at many moments and expect a whole word after .7 s and nothing running after 1.2 s. Scroll away in mid-wipe and expect nothing running at once.
3. With reduced motion, `loop={false}` shows its last word.
4. After the last word of `loop={false}`, `display: none` and back starts nothing.

#### Examples and docs
Usage, with `clientUsage: true` and `useState` among its imports:

```tsx
export function Headline() {
  const [paused, setPaused] = useState(false);

  return (
    <>
      <h1>
        Build something <RotatingText words={["brilliant", "fast", "yours"]} paused={paused} />
      </h1>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
    </>
  );
}
```

- `rotating-text-headline-ending`, **"Headline ending"**: `Build something {…}` in heading type, with a pause button.
- `rotating-text-last-word-stays`, **"Last word stays"**: `loop={false}`, with a pause button.

Accessibility: "Screen readers get all the words at once, joined with commas, or your `label`. Give people a button that sets `paused`. Don't put it inside a link or a button: its name would not match the word on screen."
Motion: "It stops off screen and when `paused` is set, always on a whole word. With reduced motion, only the first word is shown, so choose one that finishes the sentence; with `loop={false}` it is the last."

#### Not chosen
Tried:
- A `clip-path` wipe with a separate beam: the two ran on different threads, and the beam came loose from the edge.
- Freezing everything when paused: two half words with a line through them.

Ruled out without building:
- Words that slide or flip up: a familiar demo, and not this library's.
- Animating the slot's width: moves the neighbours, and costs a layout per frame.
- Cross-fading: two words over each other, both hard to read.

### 6.9 Particles (`particles`)

#### Purpose

"Dust in a beam of light: specks glow as the light passes over them, then cool." For heroes, empty states and sign-in pages. It is the only canvas effect of the milestone.

#### Props

```ts
export interface ParticlesOwnProps {
  /** Three colours a speck glows, from just lit to nearly cold. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * How many specks: `0.5` is half as many. The number follows the size of the box and stops at
   * 500, which a box of 1440 × 800 pixels reaches at `1`. Default `1`.
   */
  density?: number | undefined;
  /** Fades the specks to 30% behind text in the middle of the section. Default `true`. */
  quiet?: boolean | undefined;
  /** The light follows a mouse or pen over the parent element. Default `false`. */
  interactive?: boolean | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the dust and the light where they are.
   * Default `1`.
   */
  speed?: number | undefined;
  /** Holds the dust and the light where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
}
```

- `density` is a multiplier, not a count: a fixed count is crowded on a phone and empty on a wide screen. It goes through `multiplier` (§4.3), so 0 counts as 1. For no dust, leave the effect out.
- `quiet`: §4.10.
- `interactive` is off by default, so a background never reacts unless somebody chose it.
- Left out: speck size, grey's colour, links between specks.

#### Structure and values

```
div[data-glowyx-particles][data-quiet]
  div[data-particles-room]        absolute inset-0; container-type: size
    div[data-particles-light]     the light itself
  svg                             the server's specks, a g for each ink; removed after the canvas has drawn
  canvas                          the specks
  i[data-particles-ink] ×4        hidden; they hold the colours for the canvas to read
  style
```

The light's classes: `glowyx opacity-[calc(0.09_+_0.09_*_var(--glow-dark,0))]`, which is 9%, in dark mode 18%. `glowyx` is no utility: it marks an element that our classes style, and the prebuilt stylesheet does nothing without it (§4.2).

Root style: `--glowyx-particles-1`, the first colour.

```css
[data-glowyx-particles] svg,[data-glowyx-particles] canvas,[data-particles-room]{position:absolute;inset:0;width:100%;height:100%}
[data-glowyx-particles][data-quiet] svg,[data-glowyx-particles][data-quiet] canvas{-webkit-mask-image:radial-gradient(32rem 15rem,#0000004d 70%,#000);mask-image:radial-gradient(32rem 15rem,#0000004d 70%,#000)}
[data-particles-room]{container-type:size}
[data-particles-light]{--glowyx-particles-size:clamp(300px,65cqmax,850px);position:absolute;left:70%;top:34%;
  width:var(--glowyx-particles-size);height:var(--glowyx-particles-size);margin:calc(var(--glowyx-particles-size)*-.5);will-change:transform;
  background:radial-gradient(closest-side,var(--glowyx-particles-1),
    color-mix(in oklab,var(--glowyx-particles-1) 80%,transparent) 20%,
    color-mix(in oklab,var(--glowyx-particles-1) 47%,transparent) 40%,
    color-mix(in oklab,var(--glowyx-particles-1) 20%,transparent) 60%,
    color-mix(in oklab,var(--glowyx-particles-1) 5%,transparent) 80%,transparent)}
[data-particles-ink]{position:absolute;visibility:hidden;transition:none!important}
```

**The light is an element, not a drawing.** It is sized by the box in CSS alone, so the server's page already has it, in the right theme, at any size. The script only writes its `transform`. The mask leaves it alone, because it is broad light and keeps the first rule of §4.10 by itself. The last CSS rule is there because a page-wide colour transition would hand the canvas a half-changed colour.

**The inks.** Each `i` has its colour in `style.color` and its strength as an opacity class. The canvas reads both, so the token works for a canvas too. The four `g` of the server's `svg` have the same classes.

| Ink | Colour | Classes | Light, dark |
|---|---|---|---|
| grey (cold) | `var(--foreground, oklch(0.18 0.02 265))` | `glowyx opacity-26` | 26%, 26% |
| 1, just lit | first colour | `glowyx opacity-[calc(0.65_-_0.1_*_var(--glow-dark,0))]` | 65%, 55% |
| 2, cooling | second colour | `glowyx opacity-[calc(0.75_-_0.29_*_var(--glow-dark,0))]` | 75%, 46% |
| 3, nearly cold | third colour | `glowyx opacity-[calc(0.85_-_0.51_*_var(--glow-dark,0))]` | 85%, 34% |

**How many.** `clamp(round(min(width × height / 2200, 500) × density), 12, 500)`. The inner limit is there so that a lower `density` helps on a big section too:

| Box | `density` 0.5 | 1 | 2 |
|---|---|---|---|
| 320 × 560 | 41 | 81 | 163 |
| 960 × 480 | 105 | 209 | 419 |
| 1440 × 800 | 250 | 500 | 500 |
| 1920 × 1080 | 250 | 500 | 500 |

**Speck number i.** Everything comes from `i`, so the server and browser agree. `frac` keeps the part after the decimal point, and `hash` uses whole-number maths, which gives the same answer everywhere:

```ts
function hash(i: number, salt: number): number {
  let n = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}
```

| Value | Formula |
|---|---|
| Position, as fractions of the box | `u = frac(0.5 + (i+1)·0.7548776662 + 0.09·hash(i,1))`, `v = frac(0.5 + (i+1)·0.569840291 + 0.09·hash(i,2))`. Any first n specks are spread evenly |
| Radius | `0.8 + 1.2·s²` px, with `s = hash(i,0)` |
| Speed | `3 + 5·s` px/s |
| Heading | `hash(i,3)·2π + 0.5·sin(0.3·t + hash(i,4)·2π)`, so it wanders |

A speck that leaves one side comes back on the other. The wrap has 2% of margin outside each edge.

**Where the light goes.**
- Its reach is `R = clamp(0.26 × the longer side, 120, 340)` px. The glow you see has a radius of 1.25 R.
- It wanders: `u = 0.5 + 0.36·cos(0.3·t − 0.982)`, `v = 0.48 + 0.3·sin(0.46·t − 0.485)`. At `t = 0` that is (0.7, 0.34), and it is moving right and down, **away** from the trail in the still frame.
- It eases towards its goal by `1 − e^(−k·dt)`, with k = 9 for a pointer and 2 otherwise. When the pointer leaves, it drifts back.
- Following a pointer, the light and its reach shrink to 0.6, easing with k = 4.
- `transform: translate3d((u − 0.7)·width px, (v − 0.34)·height px, 0) scale(size)`.

**Warmth.** Each speck holds one number, `heat`, from 0 to 1.
- Under the light: `now = 1 − smoothstep(0.55, 1, distance / R)`.
- If `now` is higher, heat rises by `1 − e^(−8·dt)` of the gap.
- Otherwise it falls by `dt / 6`, never below `now`. So a speck cools for six seconds, and the light trails cobalt, coral and sun.

**What `speed` changes.** `t` advances by dt × speed, and a speck moves by its own speed × dt × speed. Everything else uses real seconds: how the light eases (k = 9, 2 and 4), warming, the six seconds of cooling, and the fade-in. A faster light therefore leaves a longer trail, never a quicker flicker.

**Shade.** Neighbouring colours cross over a narrow band, so there is hardly any purple in between:

| Weight | Formula |
|---|---|
| colour 1 | `smoothstep(0.62, 0.70, heat)` |
| colour 2 | `smoothstep(0.30, 0.38, heat) × (1 − colour 1)` |
| colour 3 | `smoothstep(0.04, 0.16, heat) × (1 − smoothstep(0.30, 0.38, heat))` |
| grey | `1 − smoothstep(0.04, 0.16, heat)` |

**Drawing one speck.** Opacity is weight × ink strength × fade-in. Skip weights under 0.02.
- Cold: a grey circle.
- Lit: a circle 1.2 times its radius, over a halo of 5 times its radius at 0.28 of its opacity.
- The halo is a 32 px image made once per colour: a radial gradient with the same stops as the light (1, .8, .47, .2, .05, 0 at every 20%), filled with the colour by `source-in`. `ctx.filter` isn't used, because Safari lacks it.

**The still frame** (server, reduced motion, or paused from the start) shows the moment after the light has crossed from the left. `PATH` holds where the light was 0, 1, … 8 seconds before: (.7,.34) (.6,.24) (.5,.18) (.39,.19) (.29,.26) (.22,.38) (.16,.51) (.14,.64) (.15,.74). They are the wander formula at −0 to −8 s, written down as numbers because `Math.cos` may differ in the last digit between Node and a browser. A speck's warmth is the highest, over the nine points, of
```
(1 − smoothstep(0.55, 1, distance to point s / R)) · clamp(1 − (s − 1.4) / 6, 0, 1)
```

#### Behaviour

**What a server-rendered page shows.** The light, and an `svg` with the first 36 specks at percentage positions, so both fit any box and follow the theme. Warmth is worked out for a 960 × 480 box, and each speck takes its strongest shade. The `svg` is 3.9 KB of repetitive markup, and the whole effect with its CSS 7 KB before compression. Without script it stays: sparser, but finished. Halo gradients need ids: `useId()` with everything but letters, digits, `-` and `_` removed.

**When script arrives:**
1. Read the inks, size the canvas, draw the same first 36 specks in the same places.
2. Set `drawn`, which removes the `svg`.
3. The other specks fade in over 0.8 s while running. If motion is reduced or the effect is stopped, all are drawn at once. Warmth is now worked out for the real box.

Hydration gives no error and no warning in React 18.2 and 19 under StrictMode. Without a 2D context, or without `ResizeObserver`, `createField` returns `null`, nothing is drawn, and the `svg` stays.

**State.** Specks, time and the light's position live in a plain object, which `createField` makes. The component calls it in `useAttach`. Only `drawn` is React state. No render happens per frame. `lib/particle-field.ts` exports this, and nothing else:

```ts
export interface FieldOptions {
  /** From `multiplier`, so above 0 and finite. */
  density: number;
  /** The `rate` of `useSpeed`. */
  speed: number;
  interactive: boolean;
  /** Reduced motion, `paused` or a `speed` of 0: no frames run, so new specks show at once. */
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

/** Specks in the server's picture. */
export const STILL = 36;
/** A halo's share of its speck's opacity. */
export const HALO = 0.28;
/** How the light and every halo fade from the middle out. */
export const FALLOFF: readonly (readonly [at: number, opacity: number])[];

/** Speck number `i`, the same on the server and in the browser. */
export function speck(i: number): Speck;
/** The weights of the three colours and of grey, in that order, for a speck this warm. */
export function shade(heat: number): [number, number, number, number];
/** Warmth in the still picture. The box is 960 × 480 unless given. */
export function stillHeat(u: number, v: number, width?: number, height?: number): number;
/** `null` without a 2D context or a `ResizeObserver`. `inks`: grey, then the three colours. */
export function createField(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  light: HTMLElement,
  inks: readonly HTMLElement[],
  options: FieldOptions,
): Field | null;
```

**Frame loop.** `const { rate, stopped } = useSpeed(speed, paused)` and `const onScreen = useRunning(ref)`. `stopped` stays out of `useRunning` here, because Particles looks for a new theme as long as it is on screen, moving or still. The rest is as in every continuous effect: `data-paused` is `pausedValue(stopped, onScreen)`, and the field gets `rate` as its `speed` and `stopped || reducedMotion` as `still`.

The loop is `useFrame((dt) => field.current?.advance(dt), onScreen && !stopped && !reducedMotion)`. `advance` adds up `dt` and does nothing until 0.03 s has gathered, then moves and draws. The dust moves less than half a pixel between two such pictures, and 30 a second cost half as much as 60.

**Colours and theme changes.** Looking is cheap, rebuilding isn't, so they are separate.
- **Look:** read `getComputedStyle(ink).color` and `.opacity` from the four inks and compare them, as one string, with the last look. Only if something differs, make the three halo images again and draw.
- A canvas rejects `var()`, which is why the inks exist. Before setting `fillStyle` to a computed colour, set it to a plain hex: `#0c0f16`, `#3a6bf5`, `#ff6f57`, `#f3d13c`. If a browser rejects the colour string, the hex remains.
- **When to look:**
  - on the next frame after any attribute changes on the root or an ancestor (one `MutationObserver`, no filter), and after that at most every 250 ms. This makes a theme button feel instant
  - when the effect comes on screen, and every 500 ms while it is there, moving or still. This catches every other way to switch: a new stylesheet, a media query, a theme on an element that isn't an ancestor
  - when `colors` changes
  - With this, `.dark`, `data-mode` and an added stylesheet all show within 700 ms, moving or still, and the first two usually within 80 ms.
- An ancestor whose `style` is written every frame, such as Tilt Card's, causes no new halo images.

**Size and sharpness.** A `ResizeObserver` on the root sets the canvas to box × ratio and draws in the same callback, so no empty frame shows. The box is `clientWidth` × `clientHeight`: a transform on a parent changes the rectangle in the window, which is read for the pointer only. Ratio is the least of `devicePixelRatio`, 2, and `√(8,000,000 / area)`: a very tall page can't ask for a huge canvas. Compare `devicePixelRatio` before each picture and on window `resize`, and resize if it changed (zoom, another screen). Positions are fractions, so resizing moves nothing abruptly. A box of zero size, as in print, draws nothing and keeps its specks.

**Specks that come and go** with the size of the box or with `density`:
- Surplus ones go at once, the last numbers first.
- A new one starts cold, with heat 0, once the light has moved. Before that, while `t` is 0, it has the still frame's warmth, and a resize works out the warmth of every speck again: a phone that is turned shows what a fresh load would.
- It fades in over 0.8 s while the loop runs. With `still` it is there at once, and so is one that was fading in when `still` was set.

**Pointer.** The root ignores the pointer, so the listeners sit on `root.parentElement`: `pointermove` and `pointerleave`, both passive. They hear the pointer over buttons and text too. `usePointerFollow` (§4.9) isn't used: it runs a frame loop of its own, and Particles already has one.
- Ignore `pointerType === "touch"`.
- The handler only stores where the pointer is in the window. The frame loop makes a goal of it.
- For that it reads the root's rectangle once and keeps it. Forget it on `pointerleave`, on resize, and on any scroll (one capturing, passive listener on `window`, which doesn't look at the event's target).
- No `pointermove` follows a scroll. So the first picture after one reads the rectangle again and moves the goal, or clears it if the pointer is no longer over the section, as in §4.9. The root's own rectangle decides that, because the root fills the section.

**Prop changes in flight.** `speed` and `interactive` apply from the next picture. Turning `interactive` off clears the goal.

**Clean-up.** `field.destroy()` removes both observers, the listeners, the pending frame and the timer. StrictMode destroys the first field and makes a second.

#### Without motion or script, off screen, paused, forced colours
- **Reduced motion:** the still frame drawn once at the full count. It redraws only for size, theme or changed props, and `interactive` does nothing. If the setting changes while it runs, it freezes.
- **No script:** the light and the server's 36 specks.
- **Off-screen, hidden tab, `paused`, `speed` 0:** the loop stops and the canvas keeps its picture.
- **Forced colours:** hidden.

#### Assistive tech and keyboard
As §4.10. The pointer light carries no information and has no keyboard match: it marks a place, and focus already has its ring.

#### Edge cases
- **320 px:** 81 specks at 320 × 560.
- **Small card:** at least 12 specks. Under about 280 × 280 the server's surplus specks disappear on hydration. The whole card is inside the quiet zone; for a card with no text over the dust, set `quiet={false}`.
- **Text that isn't in the middle:** see §4.10.
- **Scrolling panel:** the capturing scroll listener keeps the light under the pointer.
- **Several on a page:** the same pattern each time, as `i` starts from 0. Side by side at the same size it shows. `density` does not change that; use one large field behind them instead.
- **Inside a heading, link or button:** the root is a `div`. Use `render={<span />}` where only phrasing content is allowed.

#### Cost
On a quiet page and a CPU slowed four times: 242 ms of main thread a second, against 1.2 for Aurora. No layouts, 30 style recalculations a second, no dropped frames.

This is the one background that costs much more than Aurora. It is accepted because 200 specks that each cool on their own can't be done with `transform` alone. The docs say so, and suggest a lower `density`, or another background, for heavy pages.

#### Tests
Unit, with a stub 2D context that counts circles and gradients:
- the shared contract (§8.2)
- 36 specks from the server; they stay when `getContext` returns `null`, and go once the canvas has drawn
- `speck`, `shade` and `stillHeat` as plain functions. In the still frame at 960 × 480 they give 209 specks, 20 of them between two shades. A speck between two shades is drawn as two circles, so that picture has 229
- 12 specks at least, 500 at most, 250 at 1920 × 1080 with `density={0.5}`, none drawn in an empty box
- with reduced motion, `triggerResize` from 320 × 560 to 960 × 480 draws the 229 circles in that same callback
- 8 steps of 16 ms make 4 pictures; `triggerResize` draws at once
- 60 writes to an ancestor's `style` make no new halo image; a changed ink colour makes three
- StrictMode leaves one set of listeners; nothing draws or listens after unmount
- a touch move changes nothing with `interactive`, and listeners do nothing once it is turned off
- a scroll that takes the section from under a still pointer sends the light back to its own path
- the listeners on the parent come off again: the shared contract counts only those on `window` and `document`

Real browser. The shared checks for continuous effects look for animations, and Particles has none (§8.3), so its own spec does the same with pictures of the canvas:
- `paused`, after a resize too, and scrolled away: the canvas doesn't change.
- Reduced motion on: toggle `.dark` on `<html>`, then in another page add a stylesheet that changes `--foreground`. The canvas's pixels change both times.
- Move the mouse across a button inside the section and check blue pixels gather near it, in a page scrolled by 300 px.
- Contrast next to the letters of a hero, light and dark, at 0, 8 and 20 s: 4.5:1 or more. The helper is shared with Grid Pattern (§8.3).

#### Examples and docs
- Usage, and the note "The parent it fills": §4.10.
- `particles-hero`, **"Hero"**: headline and muted line, defaults.
- `particles-follow-the-pointer`, **"Follow the pointer"**: `interactive`.
- Accessibility: "Decorative: hidden from assistive tech, and clicks pass through it. The specks fade behind text in the middle of the section, so a hero stays readable. Put body text that sits anywhere else on a card, or add `opacity-30`. Without Tailwind, set it in `style`: `{ opacity: 0.3 }`. Give people a button that sets `paused`."
- Motion: "It draws on a canvas about 30 times a second, which costs more than our other backgrounds, and less with a lower `density`." Then the shared `pausesNote` (§5).

#### Not chosen
- Coloured specks with no light to be seen. In dark mode it was a black panel with confetti.
- Three pools, with coral and sun ones trailing the light: it turned into a second Aurora, showed faint rings, doubled the cost and took `foreground` below 3:1.
- The light painted on the canvas: the server can't show it, and the script would have to draw it 30 times a second.
- Brighter specks instead of a light: they break the second rule of §4.10.
- Out-of-focus discs, grey or coloured: they looked like stains.
- Lines between near specks: the best-known particle demo there is.
- Specks that flee the pointer: also familiar, and it moves things behind the text. The pointer brings light instead.
- Hard ring halos: they looked like map pins.

### 6.10 Grid Pattern (`grid-pattern`)

#### Purpose

"A sheet of dots or lines, lit from behind by a passing light." For heroes, feature sections and behind diagrams.

#### Props

```ts
export interface GridPatternOwnProps {
  /** What the sheet is made of. Keep `"lines"` behind cards and large type, never behind a paragraph. Default `"dots"`. */
  variant?: "dots" | "lines" | undefined;
  /** Pixels from one dot or line to the next, from 8 to 400. Default `24` for dots, `40` for lines. */
  gap?: number | undefined;
  /** Fades the pattern to 30% behind text in the middle of the section. Default `true`. */
  quiet?: boolean | undefined;
  /** Three colours, from the light's crisp edge to its tail. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the light where it is. Default `1`
   * (the light crosses in 27 seconds). Another speed while it moves puts it in another place.
   */
  speed?: number | undefined;
  /** Holds the light where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
}
```

- `gap` has two defaults because lines at 24 px are too busy behind text. It is held to its range with `within(gap ?? base, 8, 400, base)` (§4.3), where `base` is the default of the variant. It has the name Marquee uses for the same thing.
- `quiet` earns its place because a hero with a muted line is the main use, and it has to be readable without anyone reading the docs. Set it to `false` behind cards and headings alone.
- **`lines` never goes behind a paragraph.** A lit line runs through a whole row of words and reads as struck-out text. `quiet` softens that and doesn't cure it.
- Left out: dot radius, angle, a highlight count.

#### Structure and values

```
div[data-glowyx-grid-pattern][data-variant][data-quiet]
  div[data-grid-pattern-rest]     the resting sheet: one flat colour, masked by the pattern
  div[data-grid-pattern-lit]      masked by the pattern, a little larger; container-type: size; it holds
    div[data-grid-pattern-light] ×2   the two passing lights
  style
```

Classes of the resting sheet: `glowyx bg-[var(--foreground,oklch(0.18_0.02_265))] opacity-22`. The mark `glowyx` comes first, or the sheet has no colour with the prebuilt stylesheet (§4.2). The fallback is for themes without the token.

Root classes for strength, 75%, 70% and 80%, in dark mode 75%, 60% and 45%:

```
[--glowyx-grid-pattern-mix-1:75%]
[--glowyx-grid-pattern-mix-2:calc(70%_-_10%_*_var(--glow-dark,0))]
[--glowyx-grid-pattern-mix-3:calc(80%_-_35%_*_var(--glow-dark,0))]
```

Root style: `--glowyx-grid-pattern-1…3` (the colours), `--glowyx-grid-pattern-gap: 24px`, `--glowyx-grid-pattern-duration: 27s`, which is `seconds(27 / rate)`.

```css
[data-glowyx-grid-pattern][data-variant=dots]{--glowyx-grid-pattern-offset:0px;
  --glowyx-grid-pattern-rest:radial-gradient(circle,#000 .75px,transparent 1.25px);
  --glowyx-grid-pattern-lit:radial-gradient(circle,#000 1.4px,#0000002e 2px,transparent 6px)}
[data-glowyx-grid-pattern][data-variant=lines]{--glowyx-grid-pattern-offset:-1px;
  --glowyx-grid-pattern-rest:linear-gradient(#000 1px,transparent 1px),linear-gradient(90deg,#000 1px,transparent 1px);
  --glowyx-grid-pattern-lit:var(--glowyx-grid-pattern-rest)}
[data-glowyx-grid-pattern] [data-grid-pattern-rest]{position:absolute;inset:0;
  -webkit-mask-image:var(--glowyx-grid-pattern-rest);mask-image:var(--glowyx-grid-pattern-rest);
  -webkit-mask-size:var(--glowyx-grid-pattern-gap) var(--glowyx-grid-pattern-gap);mask-size:var(--glowyx-grid-pattern-gap) var(--glowyx-grid-pattern-gap);
  -webkit-mask-position:var(--glowyx-grid-pattern-offset) var(--glowyx-grid-pattern-offset);mask-position:var(--glowyx-grid-pattern-offset) var(--glowyx-grid-pattern-offset)}
[data-glowyx-grid-pattern] [data-grid-pattern-lit]{position:absolute;inset:0;container-type:size;
  -webkit-mask-image:var(--glowyx-grid-pattern-lit);mask-image:var(--glowyx-grid-pattern-lit);
  -webkit-mask-size:var(--glowyx-grid-pattern-gap) var(--glowyx-grid-pattern-gap);mask-size:var(--glowyx-grid-pattern-gap) var(--glowyx-grid-pattern-gap);
  -webkit-mask-position:var(--glowyx-grid-pattern-offset) var(--glowyx-grid-pattern-offset);mask-position:var(--glowyx-grid-pattern-offset) var(--glowyx-grid-pattern-offset)}
[data-glowyx-grid-pattern][data-quiet]{-webkit-mask-image:radial-gradient(32rem 15rem,#0000004d 70%,#000);mask-image:radial-gradient(32rem 15rem,#0000004d 70%,#000)}
[data-glowyx-grid-pattern] [data-grid-pattern-light]{position:absolute;top:0;left:0;width:calc(72cqw + 37cqh);height:100%;will-change:transform;
  transform:translate3d(var(--glowyx-grid-pattern-from),0,0);
  --glowyx-grid-pattern-light-1:color-mix(in oklab,var(--glowyx-grid-pattern-1) var(--glowyx-grid-pattern-mix-1),transparent);
  --glowyx-grid-pattern-light-2:color-mix(in oklab,var(--glowyx-grid-pattern-2) var(--glowyx-grid-pattern-mix-2),transparent);
  --glowyx-grid-pattern-light-3:color-mix(in oklab,var(--glowyx-grid-pattern-3) var(--glowyx-grid-pattern-mix-3),transparent);
  background:linear-gradient(290deg,transparent 34.5cqh,
    var(--glowyx-grid-pattern-light-1) calc(34.5cqh + 1px) calc(34.5cqh + 10cqw),
    color-mix(in oklab,var(--glowyx-grid-pattern-light-1) 45%,transparent) calc(34.5cqh + 17cqw),
    var(--glowyx-grid-pattern-light-2) calc(34.5cqh + 26cqw) calc(34.5cqh + 32cqw),
    var(--glowyx-grid-pattern-light-3) calc(34.5cqh + 45cqw),
    color-mix(in oklab,var(--glowyx-grid-pattern-3) 1%,transparent) calc(34.5cqh + 67cqw))}
@keyframes glowyx-grid-pattern-cross{
  from{transform:translate3d(calc(-94cqw - 38cqh),0,0)}
  to{transform:translate3d(122cqw,0,0)}}
@media (prefers-reduced-motion: no-preference){[data-glowyx-grid-pattern] [data-grid-pattern-light]{
  animation:glowyx-grid-pattern-cross var(--glowyx-grid-pattern-duration) linear infinite;
  animation-delay:var(--glowyx-grid-pattern-delay)}}
[data-glowyx-grid-pattern][data-paused] [data-grid-pattern-light]{animation-play-state:paused}
```

Inline style of the two lights:

| Light | `--glowyx-grid-pattern-from` | `--glowyx-grid-pattern-delay` |
|---|---|---|
| 1 | `calc(14cqw - 19cqh)` | `calc(var(--glowyx-grid-pattern-duration)*-.5)` |
| 2 | `calc(-94cqw - 38cqh)` | `0s` |

They run half a cycle apart, so one front leaves as the other enters. `from` is where the delay puts that light at time 0: light 1 is halfway between the two ends of the keyframes. That keeps the still frame and the first moving frame equal, and it puts the front at about 86% of the width, clear of a centred headline. The first frame shows the signature of the effect, which matters because with reduced motion, or without script, it is the whole effect.

**The front leans because the gradient does, not the box.** 34.5cqh is how far a 20° lean reaches over the full height, so the front runs through the box's top corner whatever its shape. A box turned with `rotate(20deg)` gave the same picture, but Firefox drew it at 4 frames a second: a turned layer with a gradient mixed in oklab is dear there. With the box upright it runs at 120. Don't bring the rotation back.

A lit dot is 1.4 px in radius, a resting one .75 px, so dots swell as the light arrives, and an 18% halo reaches 6 px. The halo is why `gap` has a floor of 8. The -1 px offset for lines hides the first line under the container's own edge.

#### Behaviour
The masks stand still and the lights slide behind them. Only `transform` changes. No state besides `useSpeed` and `useRunning`. Resizing needs no script, as everything is in percentages. A new `gap` or `variant` applies at once without restarting the light.

#### Without motion or script, off screen, paused, forced colours
As §4.10. The still frame has one light most of the way across, its front in full view, and the second still outside on the left.

#### Assistive tech and keyboard
As §4.10.

#### Edge cases
- **Odd widths:** the pattern starts at the top left, so lines stay on whole pixels. The last cell may be cut.
- **320 px:** the light is as wide as 72% of the box plus its lean, so the front crosses at a slant from corner to corner.
- **Very tall sections:** the lean is part of the geometry, so the front spans the full height at any shape.
- **Text that isn't in the middle:** see §4.10.
- **A caller's own mask** on the root needs `quiet={false}`: our `<style>` outranks a Tailwind class.
- **Masks:** every browser at our floor has the `-webkit-` form, so write both.
- **Several on a page:** independent. **Scrolling panel:** clipped by the root.

#### Cost
0.9 ms of main thread a second on a quiet page, against 1.2 for Aurora. 121 frames a second in Firefox.

#### Tests
Unit: the shared contract; both `gap` defaults, both ends of its range, and `NaN`; `quiet` on by default and off when asked; one colour repeats, extra ones are ignored, none means the default; animation only inside the no-preference query.

Real browser:
- Freeze animations at 0 and compare with reduced motion: the pictures match.
- Contrast next to the letters, as for Particles.
- In Firefox, at least 30 frames a second over two seconds.

#### Examples and docs
- Usage, and the note "The parent it fills": §4.10.
- `grid-pattern-dots`, **"Dots"**: headline and muted line.
- `grid-pattern-lines`, **"Lines"**: `variant="lines" quiet={false}` behind a card that holds the text. No example shows lines behind a paragraph.
- Accessibility: "Decorative: hidden from assistive tech, and clicks pass through it. The pattern fades behind text in the middle of the section, so a hero stays readable. Put body text that sits anywhere else on a card, or add `opacity-30`. Without Tailwind, set it in `style`: `{ opacity: 0.3 }`. Use lines behind cards and large type only. Give people a button that sets `paused`."
- Motion: "The pattern stands still and two lights slide behind it, using transform only." Then the shared `pausesNote` (§5).

#### Not chosen
- Squares that fade in and out at random: known from other sites, and random.
- A round pool of light: it read as a target and had no direction.
- A perspective floor: a known look, and not this library's.
- Animating `mask-position` or a gradient: main thread, and a repaint every frame.
- A turned box, with the gradient in sRGB: 48 frames a second in Firefox, and other mixes between the colours.

### 6.11 Waves (`waves`)

#### Purpose

"Slow swells of light along the bottom of a section." For heroes, footers and calls to action.

#### Props

```ts
export interface WavesOwnProps {
  /** Three colours, from the crest down. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the swells where they are. Default `1`
   * (the near swell repeats every 20 seconds). Another speed while they move puts them in another place.
   */
  speed?: number | undefined;
  /** Holds the swells where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
}
```

- No `height` or `side`: the root takes a style or a class. `style={{ bottom: -64 }}` or `-bottom-16` sinks the swells, and the section's `overflow: hidden` cuts off what sinks below it. `style={{ rotate: "180deg" }}` or `rotate-180` hangs them from the top. A note on the page says so.
- No `count` or `amplitude`: the three shapes and their spacing are fitted to each other, so that crests don't pile up and break the contrast.

#### Structure and values

```
div[data-glowyx-waves]
  div[data-waves-swell] ×3        far, middle, near; clipped along its crest
    svg > path ×1, ×2, ×3         the light under the crest, blurred
  style
```

**Colour arrives with nearness.** The far swell has cobalt only, the middle one cobalt and coral, the near one all three. Three full sets made nine parallel stripes.

| Swell | Period | Crest to trough | Highest crest above the bottom edge | Seconds per period | Direction | Light scale `k` | Paths |
|---|---|---|---|---|---|---|---|
| far | 560 px | 26 px | 236 px | 34 | left | .65 | 1 |
| middle | 720 px | 40 px | 176 px | 27 | right | .9 | 1, 2 |
| near | 960 px | 60 px | 96 px | 20 | left | 1.3 | 1, 2, 3 |

One period of each crest, as relative curves. `y` is where it starts, measured down from the swell's top:

```ts
const crests = {
  far: {
    y: 15.3,
    curves:
      "c46.7 9.4 93.3 12.1 140 8.8c46.7 -3.3 93.3 -6.1 140 -8.8c46.7 -2.7 93.3 -10.9 140 -14.2c46.7 -3.3 93.3 4.8 140 14.2",
  },
  middle: {
    y: 25.1,
    curves:
      "c60 6.7 120 10.1 180 13.3c60 3.2 120 -0.2 180 -13.3c60 -13.1 120 -27.7 180 -24.5c60 3.2 120 17.8 180 24.5",
  },
  near: {
    y: 42.9,
    curves:
      "c80 18.6 160 18 240 14.2c80 -3.8 160 -3.1 240 -14.2c80 -11.1 160 -38.7 240 -42.5c80 -3.8 160 23.9 240 42.5",
  },
};
```

With `P` the period and `N = ceil(7680 / P) + 1` repeats (15, 12 and 9). A clip has to cover the width plus one period, so this holds to 7680 px:

- **Swell**, inline style:
  - `top: calc(100% - <highest crest>px)`, `width: calc(100% + Ppx)`
  - `left`: `0` when moving left, `-Ppx` when moving right
  - `--glowyx-waves-period`: `-Ppx` or `Ppx`
  - `--glowyx-waves-duration`: `seconds(<seconds per period> / rate)`
  - `clip-path: path("M0 <y><curves × N>V200H0Z")`. It has quotes, so it goes in the `style` prop, never in the `<style>` text.
- **`svg`**, inline style: `filter: blur(9k px)`, which is 5.9, 8.1 and 11.7 px.
- **Paths:** `M-P <y + offset·k><curves × (N + 1)>`. They start one period early so the blur has no pale end.

| Path | Offset below the crest | Stroke width | Classes | Light, dark |
|---|---|---|---|---|
| 1 | 2 × k | 22 × k | `glowyx opacity-[calc(0.26_+_0.1_*_var(--glow-dark,0))]` | 26%, 36% |
| 2 | 29 × k | 24 × k | `glowyx opacity-[calc(0.22_-_0.02_*_var(--glow-dark,0))]` | 22%, 20% |
| 3 | 60 × k | 34 × k | `glowyx opacity-[calc(0.2_-_0.15_*_var(--glow-dark,0))]` | 20%, 5% |

Each path carries the mark `glowyx`, or it is at full strength with the prebuilt stylesheet (§4.2). Round computed lengths to one decimal.

```css
[data-glowyx-waves] [data-waves-swell]{position:absolute;height:200px;overflow:hidden;will-change:transform}
[data-glowyx-waves] svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none}
[data-glowyx-waves] path:nth-child(1){stroke:var(--glowyx-waves-1)}
[data-glowyx-waves] path:nth-child(2){stroke:var(--glowyx-waves-2)}
[data-glowyx-waves] path:nth-child(3){stroke:var(--glowyx-waves-3)}
@keyframes glowyx-waves-run{to{transform:translate3d(var(--glowyx-waves-period),0,0)}}
@media (prefers-reduced-motion: no-preference){[data-glowyx-waves] [data-waves-swell]{animation:glowyx-waves-run var(--glowyx-waves-duration) linear infinite}}
[data-glowyx-waves][data-paused] [data-waves-swell]{animation-play-state:paused}
```

#### Behaviour
Each swell slides by exactly one period and repeats, so there is no seam. The clip gives the crisp crest and the blurred strokes give the cooling. Both are painted once: the moving part is the swell's `transform`. No state besides `useSpeed` and `useRunning`. The strings are built once at module scope. They add about 13 KB of very repetitive markup to the page, which compresses to almost nothing. `overflow:hidden` cuts each swell to the width plus one period, so the long strings don't make long layers.

#### Without motion or script, off screen, paused, forced colours
As §4.10.

#### Assistive tech and keyboard
As §4.10.

#### Edge cases
- **Heights are fixed in pixels**, so the swells look the same in a 288 px banner and an 800 px hero. Under 236 px tall, the far crest is cut off. Contrast was measured at 640 × 288, 320 × 560, 960 × 480 and 1440 × 800, and holds in all four.
- **Very wide windows:** all three swells reach the right edge at 5120 and 7680 px, at the start, middle and end of their periods. Beyond 7680 px a swell ends early. Accepted.
- **320 px:** a third of the near swell shows at a time, so it reads as a slow tilt.
- **Text at the bottom:** it sits on the light, and stays readable by the first rule of §4.10.
- **Several on a page:** independent.

#### Cost
1.1 ms of main thread a second on a quiet page, against 1.2 for Aurora. The blur doesn't move against its own swell, so it isn't redone.

#### Tests
Unit: the shared contract; one, two and three paths; one crest's curves add up to exactly one period across and 0 down (this catches a seam); each clip reaches 7680 px plus a period; durations at `speed={2}` (`17s`, `13.5s`, `10s`); no quotes in the `<style>`.

Real browser:
- Compare the picture at the start and at the very end of a period: no seam. Allow for edge smoothing: a difference of 16 of 255 along the crests is normal and doesn't show.
- At 5120 px wide, at the end of every period, three crests reach the last pixel column.
- `document.documentElement.scrollWidth` doesn't exceed the window at 320 px.
- Contrast of `muted-foreground` against the worst pixel, light and dark: 4.5:1 or more, with the shared helper `worstContrast` (§8.3).

#### Examples and docs
- Usage, and the note "The parent it fills": §4.10.
- Note "Lower, or from the top": "`-bottom-16` sinks the swells, `rotate-180` hangs them from the top. Without Tailwind, set it in `style`: `{ bottom: -64 }` or `{ rotate: "180deg" }`."
- `waves-hero`, **"Hero"**: headline above, swells below.
- `waves-from-the-top`, **"From the top"**: `style={{ rotate: "180deg" }}` in a footer, so that the copied code works with and without Tailwind.
- Accessibility: "Decorative: hidden from assistive tech, and clicks pass through it. With the default colours, text keeps 4.5:1 contrast on the page background in light and dark mode, muted text included. Give people a button that sets `paused`."
- Motion: "Three layers slide sideways using transform only, and their blur is painted once." Then the shared `pausesNote` (§5).

#### Not chosen
- Solid coloured hills: the usual footer wave, and heavy behind text.
- A straight top-to-bottom gradient inside each swell: colour changed with height rather than along the crest, and looked like a desert.
- Equal swells, evenly spaced, or all three colours in each: rainbow stripes. Growing them towards the front, and bringing the colours in one by one, gave depth.
- A dark crest at 38%: 4.65:1, too close to the limit for a difference you can hardly see.
- Filling each swell with the page colour to hide the one behind: wrong on any other background.
- Changing the path every frame: main thread, for a difference nobody would see.

### 6.12 Beams (`beams`)

#### Purpose

"Three beams of light that hang above a section and swing slowly across it." For heroes, launch pages and pricing headers.

#### Props

```ts
export interface BeamsOwnProps {
  /** Three colours, from each beam's crisp edge to its soft side. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the beams where they are. Default `1`
   * (the first beam swings out and back in 20 seconds). Another speed while they move puts them in
   * another place.
   */
  speed?: number | undefined;
  /** Holds the beams where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
}
```

- No angle or count: the three lean away from each other, so they don't cross and stack up. `style={{ scale: "-1 1" }}` or `-scale-x-100` on the root makes the light come from the right, and a note on the page says so.
- No pointer: a light that follows the pointer belongs to Spotlight Card and to Particles.

#### Structure and values

```
div[data-glowyx-beams]
  div[data-beams-beam] ×3     placed and leaning; still
    div[data-beams-light]     the beam; swings about its source
  style
```

| Beam | `left` | `--glowyx-beams-width` | `--glowyx-beams-lean` | `--glowyx-beams-swing` | `--glowyx-beams-duration` |
|---|---|---|---|---|---|
| 1 | `4%` | `22deg` | `-16deg` | `9deg` | `20s` |
| 2 | `30%` | `12deg` | `-28deg` | `-7deg` | `27s` |
| 3 | `60%` | `18deg` | `-40deg` | `-9deg` | `34s` |

All five are inline styles, and each duration is `seconds(… / rate)`. They are Aurora's three, unequal so the beams never line up. Beam 1 swings one way and the others the opposite, so the fan opens and closes.

Root classes for strength, 26%, 30% and 36%, in dark mode 34%, 26% and 5%:

```
[--glowyx-beams-mix-1:calc(26%_+_8%_*_var(--glow-dark,0))]
[--glowyx-beams-mix-2:calc(30%_-_4%_*_var(--glow-dark,0))]
[--glowyx-beams-mix-3:calc(36%_-_31%_*_var(--glow-dark,0))]
```

Root style: `--glowyx-beams-1…3`, the colours. The pieces inside have no classes, so none needs the mark `glowyx`.

```css
[data-glowyx-beams] [data-beams-beam]{position:absolute;top:-24%;height:170%;aspect-ratio:1;
  translate:-50% 0;transform-origin:50% 0;rotate:var(--glowyx-beams-lean)}
[data-glowyx-beams] [data-beams-light]{position:absolute;inset:0;transform-origin:50% 0;will-change:transform;
  background:conic-gradient(from 180deg at 50% 0,transparent,
    color-mix(in oklab,var(--glowyx-beams-1) var(--glowyx-beams-mix-1),transparent) .12deg,
    color-mix(in oklab,var(--glowyx-beams-1) calc(var(--glowyx-beams-mix-1)*.45),transparent) calc(var(--glowyx-beams-width)*.22),
    color-mix(in oklab,var(--glowyx-beams-2) var(--glowyx-beams-mix-2),transparent) calc(var(--glowyx-beams-width)*.42),
    color-mix(in oklab,var(--glowyx-beams-3) var(--glowyx-beams-mix-3),transparent) calc(var(--glowyx-beams-width)*.68),
    color-mix(in oklab,var(--glowyx-beams-3) 1%,transparent) var(--glowyx-beams-width),
    transparent calc(var(--glowyx-beams-width) + .1deg));
  -webkit-mask-image:radial-gradient(farthest-side at 50% 0,#000 40%,transparent 96%);
  mask-image:radial-gradient(farthest-side at 50% 0,#000 40%,transparent 96%)}
@keyframes glowyx-beams-swing{0%,100%{transform:rotate(0)}50%{transform:rotate(var(--glowyx-beams-swing))}}
@media (prefers-reduced-motion: no-preference){[data-glowyx-beams] [data-beams-light]{animation:glowyx-beams-swing var(--glowyx-beams-duration) ease-in-out infinite}}
[data-glowyx-beams][data-paused] [data-beams-light]{animation-play-state:paused}
```

Four details that matter:
- `translate`, not `transform`, does the centring: it applies before `rotate`, so each beam turns about its own source.
- The dip to 45% cobalt before coral keeps purple out.
- In dark mode sun is 5%: at 14% that side of the beam was olive. Now it reads as cobalt cooling to an ember. Cobalt stays at 34%, because muted text is at its limit there.
- The tail ends in 1% sun, not plain `transparent`. Firefox drew a grey fringe there otherwise.

#### Behaviour
The gradient never changes; a child that holds it rotates. That avoids `@property`, which can't ship in our `<style>` under React 18, and it needs only `transform`. No state besides `useSpeed` and `useRunning`. Beam length follows the section's height and beam position its width, so resizing needs no script.

#### Without motion or script, off screen, paused, forced colours
As §4.10. The still frame is the fan at rest.

#### Assistive tech and keyboard
As §4.10.

#### Edge cases
- **320 px:** the third beam mostly leaves on the right, and two remain. Contrast was measured at 320 × 560, 320 × 1200 and 1440 × 800, and holds.
- **Very wide and short (1920 × 700):** wider gaps between beams; still balanced.
- **Large layers:** each beam's box is 1.7 times the section's height squared. For a section taller than about 1500 px, put Beams in a wrapper of fixed height at the top.
- **Several on a page:** independent. **Scrolling panel:** clipped by the root.

#### Cost
1.4 ms of main thread a second on a quiet page, against 1.2 for Aurora, and no blur at all. In headless Firefox, which draws in software, it runs at 35 to 52 frames a second where the others reach 120. Interpolating in sRGB changed nothing, so it stays as it is.

#### Tests
Unit: the shared contract; three beams; custom colours reach the root's properties; durations at `speed={2}` (`10s`, `13.5s`, `17s`); `-webkit-mask-image` present; animation only inside the no-preference query.

Real browser: contrast of `muted-foreground` against the worst pixel at 0, 10 and 17 s, light and dark: 4.5:1 or more, with the shared helper `worstContrast` (§8.3).

#### Examples and docs
- Usage, and the note "The parent it fills": §4.10.
- Note "From the right": "`-scale-x-100` makes the light come from the right. Without Tailwind, set it in `style`: `{ scale: "-1 1" }`."
- `beams-hero`, **"Hero"**: headline and muted line.
- `beams-from-the-right`, **"From the right"**: `style={{ scale: "-1 1" }}`, so that the copied code works with and without Tailwind.
- Accessibility: "Decorative: hidden from assistive tech, and clicks pass through it. With the default colours, text keeps 4.5:1 contrast on the page background in light and dark mode, muted text included. Give people a button that sets `paused`."
- Motion: "Three beams swing using transform only." Then the shared `pausesNote` (§5).

#### Not chosen
- Thin light lines running along paths, and violet rays over a grid: known demos.
- One spotlight that follows the pointer: Spotlight Card does that.
- Beams leaning towards each other: they crossed on phones, and the overlaps failed the contrast rule.
- Sources inside the section: they looked like floating cones.
- A stronger cobalt edge: prettier, but muted text fell to 3.3:1.

### 6.13 Magnetic (`magnetic`)

#### Purpose
"A wrapper that leans towards the pointer, with a little light escaping on that side." For the one or two buttons that matter on a landing page, or an icon link.

#### Props

```ts
export interface MagneticOwnProps {
  /** The furthest it moves, in pixels, from 0 to 64. Default `8`. */
  distance?: number | undefined;
  /** How far outside its edge the pull begins, in pixels, from 0 to 400. Default `32`. */
  reach?: number | undefined;
  /** Colour of the light behind it. `"transparent"` turns it off. Default: the theme's coral glow. */
  color?: string | undefined;
}
export type MagneticProps = Omit<useRender.ComponentProps<"span">, "ref"> & MagneticOwnProps;
```

- Root: `span`. `children`: one thing, most often a Button or a link.
- `distance` and `reach` set the character. The code holds them to their ranges with `within` (§4.1). `color` matters because the light must differ from the thing in front of it: coral suits our cobalt button.
- No spring props: nobody can guess good numbers, and a playground would be full of bad ones.

#### Structure and values

```html
<span data-glowyx-magnetic data-following class="glowyx relative isolate inline-flex">
  <span data-magnetic-light aria-hidden="true" class="glowyx pointer-events-none absolute inset-1 -z-10 rounded-[calc(var(--radius,1rem)*4)]"></span>
  <span data-magnetic-pull class="glowyx flex min-w-0 flex-auto">{children}</span>
</span>
```

- The root never moves. It is the box that is measured, so there is no feedback.
- Per axis: `lean = clamp((at − size/2) / (size/2 + reach), −1, 1)`, and `offset = lean × distance × presence`. The pull is strongest just before it lets go, as with a real magnet.
- At this damping `presence` swings a little above 1 before it settles, so the clamp under "Behaviour" comes last, after everything is multiplied.
- The light moves 1.75 times as far as the thing in front, so it shows on the pointer's side. Its opacity is `0.8 × presence`, held to 0–0.8, and it is blurred by 9 px.
- Custom properties, on the root: `--glowyx-magnetic-color` (default `var(--glow-2, oklch(0.7 0.19 30))`), and from the hook `-x`, `-y` (px) and `-light`.

```css
[data-magnetic-light]{background:var(--glowyx-magnetic-color);filter:blur(9px);opacity:var(--glowyx-magnetic-light,0);transform:translate3d(calc(var(--glowyx-magnetic-x,0px)*1.75),calc(var(--glowyx-magnetic-y,0px)*1.75),0)}
[data-magnetic-pull]{transform:translate3d(var(--glowyx-magnetic-x,0),var(--glowyx-magnetic-y,0),0)}
[data-glowyx-magnetic]:not([data-following]) [data-magnetic-light]{transition:opacity .2s ease-out}
@media (hover:hover){[data-glowyx-magnetic]:not([data-following]):not(:has(:disabled,[data-disabled],[aria-disabled=true])):hover [data-magnetic-light]{opacity:.8}}
@media print,(forced-colors:active){[data-magnetic-light]{display:none}}
@media print{[data-magnetic-pull]{transform:none}}
```

#### Behaviour
- `usePointerFollow(ref, apply, { reach, damping: 0.45, rivals: magnets, answer })`. `magnets` is one `Map` at module level.
- **One light, one button.** Only the Magnetic nearest the pointer leans; the others let go. Two buttons 16 px apart would otherwise both lean in, close the gap to 3.4 px and run two coral lights into one. With the rule the gap stays above 8.6 px while the pointer crosses back and forth, and one light rises as the other sinks.
- `answer` returns `"release"` while the root contains `:disabled`, `[data-disabled]` or `[aria-disabled=true]`, so a disabled or loading Button doesn't ask to be pressed. It still counts as the nearest, so its neighbour doesn't lean over it.
- **The pointer never loses it.** Each axis moves less than the pointer is off centre, as long as `distance` is less than `size/2 + reach`. Clamp the offset on each axis to that.

#### Without motion or script, off screen, paused, forced colours
- **Reduced motion or no script:** it stays put. On hover the light fades in evenly around it in 200 ms, but not round a disabled button.
- **Forced colours:** no light. It still leans.
- **Print:** no light and no lean.
- **Touch:** nothing happens.
- **Unmount or prop change in mid-flight:** see §4.9.

#### Assistive tech and keyboard
The two spans add no role, name or Tab stop. Keyboard focus shows nothing extra: a pull has no direction without a pointer, and Button's ring already says where you are. The ring moves with the button if the mouse is near.

#### Edge cases
- **Neighbours:** leave a gap wider than `distance` (8 px), so the one that leans can't touch the next.
- **One inside another:** don't. Both are at distance 0, so the one that had the light first keeps it.
- **Full width:** put `w-full` on both Magnetic and the Button. `flex-auto` lets the inner span fill. Without Tailwind, set it in `style`.
- **In a sentence or heading:** it is `inline-flex`, so its contents don't wrap across lines. Use it for one piece, not running text.
- **Scrolling:** the box is measured again, and a button scrolled out of reach of a still pointer goes back to rest.
- **Inside a scrolling panel:** a lean near the panel's edge can be cut off by up to 8 px.
- **Under an open dialog:** it can still lean, since the pointer is near. It can't be clicked.
- **Right to left:** nothing to do; everything is physical.
- **Many on a page:** each adds one `pointermove` handler and at most four reads a second. Three cost 12 a second. Wrap a few things, not every row of a table.
- **Containing block:** the pull always has a transform, so a `position: fixed` child would be fixed to it. Our own popups are portalled and are not affected.

#### Cost
CPU slowed four times, the mouse circling without a stop. Three Magnetics: no layouts, 48 style recalculations and 25 ms of script a second, and 110 to 150 ms of main thread a second more than the same page with the effect off. p95 frame 16.8 ms. Only while the mouse moves; at rest it does nothing.

#### Tests
Unit:
- Renders its child once, with its name. Sets the colour.
- With a mocked box, `pointermove` and hand-driven frames give the right `-x`. A touch event changes nothing.
- `distance` and `reach` are held to their ranges, and `NaN` gives the defaults.
- A disabled child stays at 0. Of two neighbours only the nearer leans.
- Reduced motion leaves out `data-following`. Unmount removes the window listener.

Real browser:
1. Move to the button's inner corner and click while it is still moving. The click handler runs. Move 33 px outside: `-x` returns to 0.
2. Rest the mouse on the button and turn the wheel until the button is out of reach: `-x`, `-y` and `-light` return to 0.
3. Under reduced motion, hover a disabled button: no light.

#### Examples and docs
- **Usage:** a Button inside `<Magnetic>`, with no props.
- `magnetic-call-to-action`, **"Call to action"**: a primary and an outline Button side by side.
- `magnetic-icon-button`, **"Icon button"**: `reach={24} distance={6}`.
- **Notes:** "Neighbours", "Full width", "Where to use it", from the edge cases above.
- **Accessibility:** "Magnetic adds nothing for screen readers or the keyboard: the button inside keeps its name, its focus ring and its place in the Tab order. It never moves out from under the pointer, and it ignores touch."
- **Motion:** "Only transforms and opacity change, and only while the pointer is near. With reduced motion it stays still and lights up on hover."

#### Not chosen
- **Starting only on the element itself:** the button jumps when touched, and nothing draws you in.
- **An invisible padded zone for the reach:** it swallows clicks meant for its neighbours.
- **Pull that fades with distance:** mushy, with no moment of letting go.
- **Light on every side:** a neon halo. Shifting it leaves light on one side only.
- **A light on keyboard focus:** coral against the cobalt ring was noise.
- **Two neighbours leaning together, held to 3 px in the gap** (ruled out without building): it would still show two lights for one pointer.

### 6.14 Tilt Card (`tilt-card`)

#### Purpose
"A card that turns towards the pointer while a blade of light slides through it." For a pricing plan, a product or a cover image. One or a few, not a wall of them.

#### Props

```ts
export interface TiltCardOwnProps {
  /** The furthest it turns, in degrees, from 0 to 20. Default `6`. */
  tilt?: number | undefined;
  /** Shows the light. Default `true`. */
  glare?: boolean | undefined;
  /** The light's body, then the two halves of its bright edge. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
}
export type TiltCardProps = Omit<useRender.ComponentProps<"div">, "ref"> & TiltCardOwnProps;
```

- Root: a `div` with `data-slot="card"` and Card's own classes, `cn(cardClasses, "relative isolate", className)`. `cardClasses` comes from `lib/card-classes.ts`, which Card uses too, so a restyled Card changes both. The effect imports nothing from `card.tsx`, not even a type: a project may have a file of its own there (§4.2).
- The props are a `div`'s and our three, as above: `CardProps` isn't imported, for the same reason. `children`: CardHeader, CardContent, CardFooter, as in Card.
- Keep `tilt` at 12 or less. The code holds it to 0–20 with `within`.
- `glare` is separate from `tilt` because some cards hold a picture that shouldn't be tinted.

#### Structure and values

The card is a sheet of paper with a lamp under it. The paper lets a fifth of the light through. Its 1 px edge is bare, so the light is at full strength there.

```html
<div data-slot="card" data-glowyx-tilt-card class="…cardClasses relative isolate">
  <span data-tilt-card-shadow aria-hidden="true" class="glowyx pointer-events-none absolute inset-0 -z-30 rounded-[inherit] shadow-[0_18px_36px_-18px_oklch(0_0_0/calc(0.3_+_0.7_*_var(--glow-dark,0)))]"></span>
  <span data-tilt-card-glare aria-hidden="true" class="glowyx pointer-events-none absolute -inset-px -z-20 rounded-[inherit]"></span>
  <span data-tilt-card-paper aria-hidden="true" class="glowyx pointer-events-none absolute -inset-px -z-10 box-border rounded-[inherit] border border-transparent"></span>
  {children}
</div>
```

With `sx` and `sy` from −1 to 1 across the card and `presence` from the hook:

| Property, on the root | Value |
|---|---|
| `--glowyx-tilt-card-x` | `sy × tilt × presence` deg |
| `--glowyx-tilt-card-y` | `−sx × tilt × presence` deg |
| `--glowyx-tilt-card-slide` | `−(sx + 0.35 × sy) × 24` % |
| `--glowyx-tilt-card-light` | `presence`, held to 0–1 |
| `--glowyx-tilt-card-color-1`, `-2`, `-3` | `colors` |
| `data-tilting` | present while `presence` is not exactly 0 |

- **The lift shadow** is black at 30%, and at 100% in dark mode, where a fainter one is lost against the page.
- **The side nearest the pointer rises** towards the viewer. It grows outwards, so the edge can't slip from under the pointer. WebKit draws it there too, but its hit test puts the right and the bottom edge up to 4 px inside the resting box. Step 5 of §4.9 holds the card all the same.
- **The blade** is one gradient at 108°. A cobalt field fades in over 32% of the gradient's length and ends in a 2 px edge, coral then sun, leaning 18°. It slides against the pointer, as a reflection does.
- **It rests off the text.** With the pointer in the middle the edge stands at 78%, near the right side of the card, and it only crosses the words when the pointer goes right. With the pointer far left, only the lit rim and a little of the field are left.
- **The paper is as big as the light**, and clear for 1 px at its rim (`border-transparent` with `background-clip: padding-box`). Paper that simply stops 1 px short has a layer edge there, and Chromium draws the lit line in steps as the card turns.
- At rest there is no transform at all, so text is drawn exactly as in Card.

```css
[data-glowyx-tilt-card][data-tilting]{transform:perspective(900px) rotateX(var(--glowyx-tilt-card-x)) rotateY(var(--glowyx-tilt-card-y))}
[data-tilt-card-shadow],[data-tilt-card-glare]{opacity:var(--glowyx-tilt-card-light,0)}
[data-tilt-card-glare]{--glowyx-tilt-card-edge:calc(78% + var(--glowyx-tilt-card-slide,0%));
 background:linear-gradient(108deg,transparent calc(var(--glowyx-tilt-card-edge) - 32%),color-mix(in oklab,var(--glowyx-tilt-card-color-1) 70%,transparent) calc(var(--glowyx-tilt-card-edge) - 3px),var(--glowyx-tilt-card-color-2) calc(var(--glowyx-tilt-card-edge) - 2px),var(--glowyx-tilt-card-color-3) calc(var(--glowyx-tilt-card-edge) - 1px),transparent var(--glowyx-tilt-card-edge))}
[data-tilt-card-paper]{background:inherit;background-clip:padding-box;opacity:.8}
[data-glowyx-tilt-card]:not([data-following]) :is([data-tilt-card-shadow],[data-tilt-card-glare]){transition:opacity .2s ease-out}
@media (hover:hover){[data-glowyx-tilt-card]:not([data-following]):hover :is([data-tilt-card-shadow],[data-tilt-card-glare]){opacity:1}}
@media print,(forced-colors:active){[data-tilt-card-shadow],[data-tilt-card-glare],[data-tilt-card-paper]{display:none}}
@media print{[data-glowyx-tilt-card][data-tilting]{transform:none}}
```

**Contrast on the light** (card, light / dark):

| | `foreground` | `muted-foreground` |
|---|---|---|
| Cobalt field (14% through the paper) | 15.7 / 13.8 | 5.70 / 6.30 |
| Coral edge (20%) | 15.2 / 12.1 | 5.52 / 5.50 |
| Sun edge (20%) | 17.4 / 10.4 | 6.30 / 4.73 |

Swept over 21 points and read from real pixels, muted text is never under 5.49:1 in light mode or 4.77:1 in dark.

#### Behaviour
- `usePointerFollow(ref, apply, { damping: 0.55 })`. No reach: the card turns when you are on it.
- The box is read as the pointer arrives, when the card is flat or nearly so. If a scroll makes it re-read while tilted, it is a few pixels out until the pointer leaves. That can't be seen. A card scrolled away from under a still pointer lies flat again.
- **The root is built** as in §4.2, with a second ref: `ref: [forwardedRef, ref]`. `data-slot` is among our own props, so it is always there. Spotlight Card does the same.
- **At a `presence` of 0** `data-tilting` and `--glowyx-tilt-card-slide` are taken away. Otherwise the blade would rest where the pointer left it, for somebody who turns on reduced motion during the visit.
- `glare={false}` leaves out the glare and paper pieces. The shadow stays, as part of the lift.
- **How far things move:** at 6° on a 340 px wide card, the point under the pointer moves 2.4 px at the side edges, 1.4 px at the bottom edge and under 1 px in the middle. A click lands where it was aimed.

#### Without motion or script, off screen, paused, forced colours
- **Reduced motion or no script:** the card stays flat. On hover the light and shadow fade in over 200 ms, with the blade at rest at 78%.
- **Forced colours:** the pieces go. The card still turns, with its system border.
- **Print:** a flat Card.
- **Touch:** it stays a Card.

#### Assistive tech and keyboard
Card has no role, and Tilt Card adds none. The pieces are `aria-hidden`. Keyboard focus inside does not turn the card: it would move the words someone is reading, and the light says nothing the focus ring doesn't. If the whole card is one link, use `render={<a href="…" />}` and add `focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring`. Button uses the same three, so they are in the prebuilt stylesheet too.

#### Edge cases
- **Background:** the paper inherits the card's background, so `className="bg-muted"` works. Without Tailwind, set it in `style`. With a see-through background the paper doubles it; use a solid one.
- **A picture that fills the card** hides the light, except at the edge. That is right for a photo.
- **`overflow-hidden` on the card** cuts off the bare edge and the lift shadow. Round the picture instead.
- **Very wide cards:** a full-width card turns too far at its ends. Use `tilt={2}` above about 600 px.
- **320 px, right to left, long content:** as Card. The tilt is physical, so it needs no mirroring.
- **Scrolling panel:** a tilted edge reaches about 3 px outside its box. Give the panel 4 px of padding.
- **`position: fixed` inside:** the transform makes a containing block while tilting. Portal it, as our popups are.
- **Inside a link or button:** the parts are `div`s, so make the card the link instead.

#### Cost
The same method: no layouts, 53 style recalculations and 16 to 18 ms of script a second, and 70 to 120 ms of main thread a second more than with the effect off. p95 frame 16.8 ms. Only while the mouse moves on the card; at rest it does nothing.

#### Tests
Unit:
- The root has `data-slot="card"` and `cardClasses`, and renders Card's parts. `glare={false}` leaves out the light and the paper.
- `tilt` is held to 0–20, and `NaN` gives 6.
- The sign of each angle at two corners: the near side rises. `data-tilting` goes when it settles.
- Touch and reduced motion do nothing. A root changed from `div` to `a` still tilts.
- `colors` of one, two, four and none.
- The contrast table above, computed from `tokens.css`.

Real browser:
1. Rest the pointer 1 px inside each edge, at three places along it for 600 ms each, and count how often `data-tilting` is added. It must be once: only a move shows whether the card has let go. WebKit is the engine that fails this if step 5 of §4.9 is missing.
2. Rest the mouse on the card and turn the wheel until the card is gone from under it: `data-tilting` goes.
3. Switch to print media while the card is tilted: its computed `transform` is `none`.

#### Examples and docs
- **Usage:** a card with a CardHeader and a CardContent, and no props.
- `tilt-card-pricing-card`, **"Pricing card"**: header, price, button.
- `tilt-card-whole-card-as-a-link`, **"Whole card as a link"**: `render={<a href="…" />}` with the three focus classes above.
- **Notes:** "How far to tilt", "Background and pictures", "The whole card as a link", from the edge cases above.
- **Accessibility:** "Tilt Card is a Card, and screen readers and the keyboard use it as one. The light stays behind the words: the default colours keep 4.5:1 in light and dark mode. Touch leaves it flat."
- **Motion:** "One transform turns the card and one slides the light, only while the pointer is over it. With reduced motion the card stays flat and the light fades in."

#### Not chosen
- **The near side sinks, as if pressed:** the edge backs away from the pointer, the card lets go and grabs again.
- **A white glare that follows the pointer:** can't be seen on a white card.
- **Three soft colour stripes:** a rainbow. Not quiet.
- **Two soft stripes:** generic, and it could belong to anyone.
- **A pale window reflection:** well made, but every glass button had it in 2008.
- **The bright edge at 55% on the surface:** handsome, but muted text over it fell to 1.67:1 in dark mode. The paper keeps it bright only at the rim.
- **A shadow that slides:** its inner edge showed on the card.
- **The blade as a rotated child, cut by `overflow: hidden`:** WebKit cut the rounded corner in steps when the card turned. A gradient needs no cutting, saves an element and costs the same.
- **A cobalt field 70% of the card wide, resting at 70%:** in the middle, where people hold the pointer, its edge ran through the text, and on a white card it came close to the window reflection above.

### 6.15 Spotlight Card (`spotlight-card`)

#### Purpose
"A card with colour hidden in it, which the pointer lights up." For a row of features or a settings grid. Cards side by side share the light.

#### Props

```ts
export interface SpotlightCardOwnProps {
  /** The colours hidden in the card, from its top left to its bottom right. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /** Radius of the light, in pixels, from 1 to 1000. It also reaches this far from outside. Default `220`. */
  size?: number | undefined;
  /** How much light the surface lets through, from 0 to 1. The edge always gets all of it. Default `0.14`. */
  intensity?: number | undefined;
}
export type SpotlightCardProps = Omit<useRender.ComponentProps<"div">, "ref"> & SpotlightCardOwnProps;
```

- Root: a `div` with `data-slot="card"` and `cardClasses`, as in Tilt Card. `children`: Card's parts.
- `size` is the radius, and the reach follows from it, so there is no `reach` prop. `within` holds both numbers to their ranges.
- `intensity` is worth its place: a card of pictures can take 0.4, one of small print needs 0.14. The docs say to stay at 0.2 or below under text.

#### Structure and values

The colours never move. They are printed under the paper at 120°: cobalt at 20%, coral at 60%, sun at 95%. The pointer is a lamp that shows the part it is near. So the glow changes colour as you cross the card, and is never the same blob twice.

```html
<div data-slot="card" data-glowyx-spotlight-card class="…cardClasses relative isolate">
  <span data-spotlight-card-light aria-hidden="true" class="glowyx pointer-events-none absolute -inset-px -z-20 rounded-[inherit]"></span>
  <span data-spotlight-card-paper aria-hidden="true" class="glowyx pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"></span>
  {children}
</div>
```

The paper covers all but the 1 px border, which gives the bright edge without a mask ring.

- On the root: `--glowyx-spotlight-card-size` (px), `-intensity`, `-color-1` to `-color-3`.
- From the hook, on the light piece only, so the card's contents aren't restyled: `-x`, `-y` (px) and `-light` (`presence`).

```css
[data-spotlight-card-light]{opacity:var(--glowyx-spotlight-card-light,0);--glowyx-spotlight-card-lamp:radial-gradient(circle var(--glowyx-spotlight-card-size) at var(--glowyx-spotlight-card-x,50%) var(--glowyx-spotlight-card-y,0px),black,transparent);
 -webkit-mask-image:var(--glowyx-spotlight-card-lamp);mask-image:var(--glowyx-spotlight-card-lamp);
 background:linear-gradient(120deg,var(--glowyx-spotlight-card-color-1) 20%,var(--glowyx-spotlight-card-color-2) 60%,var(--glowyx-spotlight-card-color-3) 95%)}
[data-spotlight-card-paper]{background:inherit;opacity:calc(1 - var(--glowyx-spotlight-card-intensity))}
[data-glowyx-spotlight-card]:not([data-following]) [data-spotlight-card-light]{transition:opacity .2s ease-out}
[data-glowyx-spotlight-card]:not([data-following]):is(:focus-visible,:has(:focus-visible)) [data-spotlight-card-light]{opacity:1}
@media (hover:hover){[data-glowyx-spotlight-card]:not([data-following]):hover [data-spotlight-card-light]{opacity:1}}
@media print,(forced-colors:active){[data-spotlight-card-light],[data-spotlight-card-paper]{display:none}}
```

**Contrast at the centre of the light,** default `intensity`, on card (light / dark):

| | `foreground` | `muted-foreground` |
|---|---|---|
| Cobalt | 15.7 / 13.8 | 5.70 / 6.30 |
| Coral | 16.2 / 13.6 | 5.89 / 6.21 |
| Sun | 17.8 / 12.3 | 6.45 / 5.63 |

At 0.2 the lowest is 4.73:1. At 0.25, muted text on sun in dark mode is 4.06:1, which fails.

#### Behaviour
- `usePointerFollow(ref, apply, { reach: size, focus: true })`.
- `reach` equals the radius, so a card starts exactly where the light would first touch it, and nothing pops. Neighbours light up together with no wrapper and no context: each reads the same pointer.
- The position springs, so the light has a little weight.
- **At a `presence` of 0** `-x` and `-y` are taken away, so with reduced motion turned on during the visit the light rests at the top too, not where the pointer left it.

#### Without motion or script, off screen, paused, forced colours
- **Reduced motion or no script:** the light stays at the middle of the top edge and fades in over 200 ms, on hover or when something inside has visible focus.
- **Forced colours and print:** a plain card.
- **Touch:** a plain card, except while a text field in it has the focus.

#### Assistive tech and keyboard
The pieces are `aria-hidden`. Tab to a link inside, and the light glides to it: keyboard users get the same effect. The focus ring stays the indicator; the light is extra. A text field shows visible focus however it is reached, so clicking or tapping into one lights the card there too, until the mouse moves. When the whole card is the link, the light sits at its centre. Add the three focus classes given for Tilt Card.

#### Edge cases
- **Background, `overflow-hidden`, pictures:** as for Tilt Card.
- **`border-0`:** the light still shows as a 1 px line outside the card. If you want none, use `colors` of `transparent` or a Card.
- **Hundreds of cards:** only those within `size` of the pointer draw. The others compare numbers and re-read their box at most four times a second. Above about 50, light a wrapper instead.
- **Scrolling under a still pointer:** the light stays with the pointer, and goes out once the card is more than `size` away.
- **320 px:** 220 px lights most of a phone-width card for mouse users. That looks fine.
- **Right to left:** cobalt stays at the top left. It is a picture, not a reading order.

#### Cost
The same method, three cards: no layouts, 61 style recalculations and 27 to 37 ms of script a second, and 70 to 180 ms of main thread a second more than with the effect off. It repaints the lit cards, which is the dear part. p95 frame 16.7 ms. Only while the mouse moves; at rest it does nothing.

#### Tests
Unit:
- As Tilt Card's, where they apply.
- Two cards follow one pointer.
- Focus inside moves the light when `:focus-visible` matches, and not when it doesn't. Stub `matches` (§9.2).
- `intensity` and `size` reach the CSS, held to 0–1 and 1–1000. `NaN` gives the defaults.
- The contrast table above, computed from `tokens.css`.

Real browser: put the pointer in the gap between two cards: both have `-light` 1. Tab into a card with the mouse away: its light is on, and its `x` is the link's centre. Click a button in a card: the light stays at the pointer.

#### Examples and docs
- **Usage:** two cards side by side, with the grid set in `style`.
- `spotlight-card-feature-row`, **"Feature row"**: three cards that share the light.
- `spotlight-card-one-colour`, **"One colour"**: `colors={["var(--glow-1)"]}`, `intensity={0.1}`.
- **Notes:** "How strong", "Background and pictures", "Many cards", from the edge cases above.
- **Accessibility:** "Spotlight Card is a Card, and the light is hidden from screen readers. Tabbing to a control inside lights it as hovering does. Default text keeps 4.5:1 in the brightest spot; keep `intensity` at 0.2 or less under text."
- **Motion:** "The light is repainted only while the pointer moves nearby. With reduced motion it stays at the top of the card and fades in."

#### Not chosen
- **One colour following the pointer:** what every spotlight card does.
- **A lens moved by transforms with a counter-moving picture inside:** should have been cheaper, but measured 479 ms a second against 359.
- **A ring mask for the edge:** needs `mask-composite` and prefixes. The paper does it with one more box.
- **No reach:** each card switched on at its own border, and the row fell apart.
- **260 px and 12%:** the whole card filled with pastel, and the light had no centre.

### 6.16 Dock (`dock`)

#### Purpose
"A bar of icon links or buttons that grow under the pointer, each over a small lamp." For the main sections of an app, or a set of tools. Three to ten items. It is a list of links first; take the effect away and it still works.

#### Props

```ts
export interface DockOwnProps {
  /** Names the bar for screen readers, such as "Main" or "Tools". */
  label: string;
  /** How big the icon under the pointer gets, from 1 to 2. `1` turns growing off. Default `1.4`. */
  magnification?: number | undefined;
  /** Where the labels show and which way the icons grow. Use `"bottom"` for a dock at the top of the page. Default `"top"`. */
  side?: "top" | "bottom" | undefined;
  /** Colour of the lamps. Default: the theme's cobalt glow. */
  color?: string | undefined;
}
export type DockProps = Omit<useRender.ComponentProps<"nav">, "ref"> & DockOwnProps;

export interface DockItemOwnProps {
  /** The item's name: its accessible name, and the label people see. */
  label: string;
  /** Makes the item a link. Without it, and without `render`, the item is a button. */
  href?: string | undefined;
  /** Turns a button off. Has no effect on a link. */
  disabled?: boolean | undefined;
}
export type DockItemProps = Omit<useRender.ComponentProps<"a">, "ref"> & DockItemOwnProps;
```

- **Dock root:** `nav`, with `aria-label={label}`. `children`: DockItems, or fragments and components that render them.
- **DockItem root:** the `a` (with `href`) or `button type="button"`. `className`, `ref`, `onClick`, `aria-current` and the rest go there. The `li` round it is ours. `children`: one icon.
- **For a router:** `render={<Link href="/inbox" />}`. `type="button"` is added only when there is neither `href` nor `render`, because on a link `type` has to be a MIME type. If you pass your own button in `render`, give it its `type` yourself.
- **`label` is required on both.** An icon bar with no names can't be used. `magnification` is held to 1–2 with `within`.
- **For tools, not pages:** `<Dock label="Tools" render={<div role="group" />}>`.

#### Semantics and keyboard

| Question | Answer | Why |
|---|---|---|
| Structure | `nav` > `ul role="list"` > `li` > `a` or `button` | "Main, navigation, list, 5 items." `role="list"` keeps the count in Safari, which drops it from unstyled lists |
| Name of an item | The label is real text inside the link | It can be translated and read by every tool, and needs no `aria-label` |
| Current page | `aria-current="page"` on the item | It is announced, and its lamp stays on |
| Tab | One stop per item, in order | They are links. A `toolbar` with arrow keys would hide all but one from Tab, and people don't expect it of a nav |
| Enter, Space | The browser's own | Nothing to add |
| Escape | Hides the labels showing. Each comes back when the pointer or focus next reaches its item | WCAG 1.4.13. It doesn't stop the event, so a dialog round it still closes |
| Safari | Links need Option+Tab unless the person changes a setting | Safari's rule for every link |

**Is Tooltip worth it? No.**
- It positions with script, and would have to chase an icon that moves every frame.
- It names nothing, so each item would need an `aria-label` as well.
- It doesn't open on touch.
- It would add Base UI's tooltip to every copied Dock.

A label inside the link is right by construction, and the look is copied from Tooltip.

#### Structure and values

```html
<nav aria-label="Main" data-glowyx-dock data-side="top" data-following
  class="glowyx relative isolate box-border inline-block max-w-full rounded-xl border border-border bg-card p-2 text-card-foreground shadow-foreground/6 shadow-xs">
  <span data-dock-cap="start" aria-hidden="true" class="glowyx pointer-events-none absolute -inset-px -z-10 box-border rounded-[inherit]"></span>
  <span data-dock-cap="end" aria-hidden="true" class="…same"></span>
  <ul role="list" class="glowyx m-0 flex list-none flex-wrap justify-center gap-y-2 p-0">
    <li class="glowyx flex">
      <a data-dock-item href="/" class="glowyx group/dock-item relative m-0 box-border flex min-w-11 cursor-pointer flex-col items-center border-0 bg-transparent px-0.5 py-0 [font:inherit] text-muted-foreground no-underline outline-none transition-colors duration-150 hover:text-foreground focus-visible:text-foreground disabled:cursor-not-allowed disabled:opacity-50 data-active:text-foreground motion-reduce:transition-none [&[aria-current]:not([aria-current=false])]:text-foreground">
        <span data-dock-icon aria-hidden="true" class="glowyx -mx-0.5 flex size-11 items-center justify-center rounded-md group-focus-visible/dock-item:shadow-[0_0_0_calc(3px/var(--glowyx-dock-scale,1))_var(--ring,oklch(0.55_0.22_265))] group-focus-visible/dock-item:outline-hidden [&_svg:not([class*='size-'])]:size-5.5 [&_svg]:shrink-0"><Icon /></span>
        <span data-dock-lamp aria-hidden="true" class="glowyx pointer-events-none absolute -z-10"></span>
        <span data-dock-label class="glowyx box-border whitespace-nowrap pt-[3px] pb-0.5 text-[0.6875rem] leading-3.5 [@media(hover:hover)_and_(min-width:640px)]:after:absolute [@media(hover:hover)_and_(min-width:640px)]:after:inset-x-0 [@media(hover:hover)_and_(min-width:640px)]:after:-inset-y-3">Home</span>
      </a>
    </li>
  </ul>
</nav>
```

Five things to watch in that markup:
- The group has a name, so a focused `.group` round the dock can't light its rings.
- The `after:` bridge exists only when the label floats. It fills the 6 px gap, so the pointer can reach the label.
- The icon span is `aria-hidden`, so an icon with a title of its own isn't read twice.
- `box-border`, `m-0`, `border-0`, `bg-transparent` and `[font:inherit]` are for pages without a CSS reset (§4.13).
- The lamp's `left:50%` is in the CSS, because it is physical on purpose: the lamp is centred with `margin-left`.

**Sizes,** at the usual text size of 16 px. They are set in `rem`, in the classes and in the CSS below, so the bar, its lamps and its labels grow with the reader's text size. Icons are 22 px in a 44 × 44 px target, side by side with no gap. The bar has 8 px of padding and a 1 px border, so it is 62 px high. Seven items are 326 px wide, and 374 px at most when grown. A grown icon is 31 px high, with 7 px of air above it inside the bar.

**The lamp has two shapes, for two meanings.**
- **You are here:** a solid bar, 24 × 3 px, with a soft glow (`0 -4px 12px 1px`), always on. It is 4.5:1 against the card in light mode and 6.8:1 in dark.
- **The light is near:** a pool on the floor of the bar, 44 × 22 px, fading out upwards from 45% of the colour, with no bar in it. Its brightness is `near²`, where `near` falls from 1 at the pointer to 0 at 120 px.

So with the pointer anywhere on the bar, exactly one item has a line under it: the current page.

**The lens.** Growth `s(d) = 1 + (m − 1) × cos²(πd / 2R)` for `d` within `R` = 120 px. Scaling each icon alone would make them overlap, so every point of the bar is moved by the integral of that curve, measured from the pointer. That is `push`:

```ts
// lib/dock-lens.ts
/** How far the lens reaches on each side of the pointer, in pixels. */
export const range = 120;

/**
 * How far a point `d` px from the pointer is pushed away from it. `extra` is what the icon at the
 * pointer gains: .4 at a magnification of 1.4.
 */
export function push(d: number, extra: number): number {
  const c = Math.max(-range, Math.min(range, d));
  return extra * (c / 2 + (range / (2 * Math.PI)) * Math.sin((Math.PI * c) / range));
}

/** A label: the middle of its item, in viewport pixels, and half its own width. */
export interface DockLabel {
  at: number;
  half: number;
}

/**
 * How far to move one or two labels so that each stays 8 px inside a page of this width, and the two
 * stay 4 px apart. The first one stays put if it can.
 */
export function fit(
  first: DockLabel,
  second: DockLabel | undefined,
  width: number,
): [first: number, second: number] {
  const hold = (at: number, { half }: DockLabel) =>
    Math.max(half + 8, Math.min(width - half - 8, at));
  let a = hold(first.at, first);
  if (!second) return [a - first.at, 0];
  let b = hold(second.at, second);
  const side = second.at < first.at ? -1 : 1;
  const apart = first.half + second.half + 4;
  if ((b - a) * side < apart) {
    b = a + side * apart;
    const over = b - hold(b, second);
    a -= over;
    b -= over;
  }
  return [a - first.at, b - second.at];
}
```

With `extra = (m − 1) × presence` and the pointer at `x`, an item from `left` to `right` now reaches from `a = left + push(left − x, extra)` to `b = right + push(right − x, extra)`. Its shift is `(a + b − left − right) / 2`, and its scale `(b − a) / (right − left)`.

- Icons stay edge to edge and never overlap.
- `push(0, extra)` is 0: **the point under the pointer does not move.** What you aim at is what you click.
- The ends move out by `push(−x, extra)` and `push(width − x, extra)`, up to 24 px on each side at 1.4.

**The bar grows by moving, not by layout.** Two copies of the bar sit behind the icons, one showing its left half and one its right. They slide apart, over the bar itself, which fills the middle. They inherit its border, radius and background, so `className="bg-muted rounded-lg"` works. It needs a solid background. They carry no shadow, so the bar's shadow ends up to 24 px short of a fully grown end. With our `shadow-xs` that can't be seen; with a large shadow it reads as a softer end.

**Labels, where there is a hover and at least 640 px:** 12 px text in a `foreground` pill, 6 px beyond the grown icon. Fades in over 120 ms. If it would leave the page, it is nudged to 8 px from the edge, with reduced motion too. While hidden it is shrunk to a dot at the middle of its item. A long label near the edge of the page would otherwise make the page scroll sideways before anyone touches the dock.

**Usually one label shows, sometimes two.** With the pointer on one item and keyboard focus on another, both labels stay up, because WCAG 1.4.13 says content shown on focus or hover stays until that focus or hover ends. If the two are neighbours, the label that was there first steps aside for the new one, so they stand 4 px apart. Reduced motion does the same.

**Labels everywhere else:** always there, under the icons, at 11 px, like a phone's tab bar. No growing. On paper it is the same, so a printed dock still names its icons.

Custom properties: on each item `--glowyx-dock-shift` (px), `-scale`, `-lamp`, `-nudge` (px). On the root `-color`, `-start` and `-end` (px).

```css
[data-dock-cap]{border:inherit;background:inherit}
[data-dock-item]{transform:translate3d(var(--glowyx-dock-shift,0),0,0)}
[data-dock-icon]{transform-origin:50% 100%;transform:scale(var(--glowyx-dock-scale,1))}
[data-dock-cap=start]{clip-path:inset(0 50% 0 0);transform:translate3d(var(--glowyx-dock-start,0),0,0)}
[data-dock-cap=end]{clip-path:inset(0 0 0 50%);transform:translate3d(var(--glowyx-dock-end,0),0,0)}
[data-dock-lamp]{left:50%;bottom:-.5rem;width:2.75rem;height:1.375rem;margin-left:-1.375rem;background:radial-gradient(50% 100% at 50% 100%,color-mix(in oklab,var(--glowyx-dock-color) 45%,transparent),transparent);opacity:var(--glowyx-dock-lamp,0);transform:scaleX(var(--glowyx-dock-scale,1))}
[data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]{bottom:-.375rem;width:1.5rem;height:3px;margin-left:-.75rem;border-radius:2px;background:var(--glowyx-dock-color);box-shadow:0 -4px 12px 1px var(--glowyx-dock-color)}
[data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp],[data-glowyx-dock]:not([data-following]) [data-dock-item]:focus-visible [data-dock-lamp]{opacity:1}
@media (hover:hover){[data-glowyx-dock]:not([data-following]) [data-dock-item]:hover [data-dock-lamp]{opacity:1}}
@media screen and (hover:hover) and (min-width:640px){
[data-glowyx-dock] [data-dock-item]{padding:0}
[data-glowyx-dock] [data-dock-label]{position:absolute;bottom:calc(100% + 6px);left:50%;border-radius:calc(var(--radius,1rem)*.875);background:var(--foreground,oklch(0.18 0.02 265));color:var(--background,oklch(0.99 0.003 260));padding:.25rem .625rem;font-size:.75rem;line-height:1rem;opacity:0;pointer-events:none;scale:.01;transform-origin:0 50%;transition:opacity .12s ease-out,scale 0s .12s;transform:translate3d(calc(-50% + var(--glowyx-dock-nudge,0px)),calc((1 - var(--glowyx-dock-scale,1))*2.75rem),0)}
[data-glowyx-dock] [data-dock-item]:is([data-active],[data-beside]) [data-dock-label],[data-glowyx-dock]:not([data-following]) [data-dock-item]:is(:hover,:focus-visible) [data-dock-label]{opacity:1;pointer-events:auto;scale:1;transition:opacity .12s ease-out}
[data-glowyx-dock][data-side=bottom] [data-dock-icon]{transform-origin:50% 0}
[data-glowyx-dock][data-side=bottom] [data-dock-label]{bottom:auto;top:calc(100% + 6px);transform:translate3d(calc(-50% + var(--glowyx-dock-nudge,0px)),calc((var(--glowyx-dock-scale,1) - 1)*2.75rem),0)}
[data-glowyx-dock][data-side=bottom] [data-dock-lamp]{bottom:auto;top:-.5rem;background:radial-gradient(50% 100% at 50% 0,color-mix(in oklab,var(--glowyx-dock-color) 45%,transparent),transparent)}
[data-glowyx-dock][data-side=bottom] [data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]{top:-.375rem;background:var(--glowyx-dock-color);box-shadow:0 4px 12px 1px var(--glowyx-dock-color)}
[data-glowyx-dock] [data-dock-item][data-dismissed][data-dismissed] [data-dock-label]{opacity:0;pointer-events:none;scale:.01;transition:opacity .12s ease-out,scale 0s .12s}}
@media (forced-colors:active){[data-glowyx-dock][data-side] [data-dock-lamp]{background:none}
[data-glowyx-dock][data-side] [data-dock-item][aria-current]:not([aria-current=false]) [data-dock-lamp]{background:Highlight;box-shadow:none;forced-color-adjust:none}}
@media (forced-colors:active) and (hover:hover) and (min-width:640px){[data-dock-label]{border:1px solid CanvasText}}
@media print{[data-dock-item],[data-dock-icon],[data-dock-cap]{transform:none}[data-dock-lamp]{opacity:0}}
```

Tailwind's order in the page isn't ours to choose, so the rules above that undo a utility carry `[data-glowyx-dock]` in front. A hidden label is at `.01` and not 0, because Chromium and WebKit count a box scaled to 0 at its full size. It shrinks towards its start, which `left:50%` puts at the middle of the item. Shrunk towards its own middle, it still lay outside the page in Firefox and WebKit.

#### Behaviour
- `usePointerFollow(ref, apply, { direct: true, focus: true, answer })`. `direct`, because the point under the pointer can only stay still if the lens is exactly there. Growth still springs in and out, and between focused items the lens glides.
- `answer` returns `"hold"` over a `[data-dock-label]` that floats. Without it, sliding along a long label would light its neighbour and take the label away. Where the labels stand under the icons it returns `"follow"`: "hold" would keep the lamp dark for a pointer that comes in over the words.
- **Measuring:** when `box` is a new object, read each item's `offsetLeft`, `offsetWidth`, `offsetTop`, `offsetHeight` and its label's `offsetWidth`, once, before writing. Items are found with `querySelectorAll("[data-dock-item]")`, so there is no context and no registering. Add the root's `clientLeft` to `offsetLeft`, which starts inside the border.
- **Room:** `m − 1` is at most `2 × (room − 8) / R`, where `room` is the smaller space between the bar and the sides of the page: `Math.min(box.left, document.documentElement.clientWidth - box.left - box.width)`. `innerWidth` won't do: it counts a scrollbar as room. A dock near the edge grows less, and never makes the page scroll sideways. Full growth at 1.4 needs 32 px on each side.
- **More than one row, or labels under the icons:** growth is 0. Lamps then use the distance in both directions, not along the row alone.
- **`data-active`** marks the nearest item once `presence` passes 0.35. **`data-beside`** marks a second item whose label stays: the focused one while the pointer leads, or the one under the pointer while focus leads. Both are set by script, never rendered by React. Script decides, not `:hover`: when the lens moves under a still pointer, the browser's `:hover` stays on the old item until the next move, and a third label showed.
- **Placing labels:** `fit(first, second, width)` gives each label's `-nudge`. `first` is the item with `data-active`, and `width` the same `clientWidth`. The nudge is written before `data-active` and `data-beside`, while the label is still a dot: Chromium and WebKit go on scrolling to where a label first stood, even after it has moved inside the page.
- **A second label goes with its reason.** When the pointer or the focus leaves the bar while the other one leads, no frame runs that would notice. So Dock's `onPointerLeave` and `onBlur` take `data-beside` off an item that is neither hovered nor focused.
- **Escape:** Dock has its own `keydown` listener on `document`, apart from the hook, because labels show with reduced motion too. It sets `data-dismissed` on each item whose label is up. `pointerover` or `focusin` on an item clears its own, and so does the mark moving on. Both ask `instanceof Element` before they look for the item. A focused item's label that was put away stays away while the pointer visits other items.
- **Reduced motion:** the hook isn't there to place labels, and `:hover` shows one before any handler runs. So Dock places every label once when it appears and again when the window changes size. Its own `onPointerOver` and `onFocus` call `fit` as well when `data-following` is missing, with the item just reached as `first`.
- **Scrolling:** a dock scrolled away from under a still pointer goes back to rest, its label included.
- **A new `magnification`** counts from the next measurement, so from the pointer's next visit.
- **Items added or removed:** found at the next measurement. Until then a new item simply doesn't grow.

#### Without motion or script, off screen, paused, forced colours
- **Reduced motion or no script:** nothing grows or slides. The label and the pool of light of the item under the pointer, and of the focused one, show. Escape works once there is script. Without script a long label near the edge of the page isn't nudged.
- **Forced colours:** the bar keeps its border as it grows, only the current page has a line, in `Highlight`, labels get an outline, and focus is a 2 px `Highlight` outline. The rule that takes the other lamps away is a safeguard: in Chromium it changes nothing that can be seen, so no check covers it.
- **Print:** nothing is grown, and the labels stand under the icons.
- **Touch:** taps do what taps do. On a phone or tablet the labels are always visible. On a laptop with a touch screen they show on hover and focus only.

#### Edge cases
- **320 px:** five items with labels are about 242 px wide. Seven wrap to two rows, 8 px apart, with nothing cut off. The docs recommend five at most for a phone.
- **400% zoom on a desktop** is also 320 px with a mouse: labels under the icons, no growing.
- **Target size:** never under 44 × 44 px at rest. Items don't shrink below that while others grow.
- **Long labels:** one line, never cut. "Notifications" as the last item near the window's edge is nudged inwards when it shows. On a phone it widens its item and the row wraps sooner.
- **One item:** it grows. **None:** an empty bar with a name; don't render it.
- **More than ten:** it wraps, and growing stops. Use a sidebar.
- **Right to left:** items run from the right, and all sums are physical.
- **Disabled items:** a disabled button still shows its label on hover, in all three engines.
- **Room above:** a grown icon's 44 px box rises about 9 px above the bar, and the top of its label is about 39 px above it. An ancestor with `overflow: hidden` cuts them off.
- **Placing it:** the docs show `className="fixed inset-x-0 bottom-4 mx-auto w-fit max-w-[calc(100%-1rem)]"`, and add: "Without Tailwind, set it in `style`." Don't use `left: 50%`: a fixed box that starts in the middle has only half the window to fill, so five items would wrap on every phone. Leave space at the end of the page so it covers nothing (WCAG 2.4.11).
- **Two docks on a page:** independent. Give them different names.

#### Cost
The same method, seven items: no layouts, 27 to 37 style recalculations and 20 to 34 ms of script a second, and about 200 ms of main thread a second more than with the effect off. That is more than Aurora adds, but it is brief: only while the mouse moves on the bar. p95 frame 16.8 ms. Icons are redrawn at each size, which keeps them sharp. `will-change` didn't make it cheaper. At rest it does nothing.

#### Tests
Unit:
- The roles, the count and the names of the items. Link or button. `render={<a href="/inbox" />}` is a link with no `type`. `aria-current`. `disabled`.
- The types demand `label` on both parts.
- Escape sets `data-dismissed`, and moving clears it.
- Touch writes nothing. Reduced motion writes only each label's `-nudge`.
- `dock-lens.test.ts`: `push(0, extra)` is 0, points keep their order, no scale below 1. `fit` at both edges of the page and with neighbours.
- Pointer on one item and focus on another marks both. Stub `matches` for `:focus-visible` (§9.2).
- `magnification` is held to 1–2, and `NaN` gives 1.4.
- The focus ring names `--ring` at full strength (§8.2).

Real browser:
1. Move across the bar 7 px at a time. At each stop the item under the pointer is the one that was there at rest. A stop exactly on the line between two items may give either.
2. Tab to the third item: its label is visible and lies above it. Rest the mouse on the fourth: both labels are visible and don't touch. Press Escape: both go and focus stays.
3. With a coarse pointer at 320 px: every label is visible and the page doesn't scroll sideways. The placing classes above keep five items in one row.
4. A dock at the end of a line, 16 px from the edge, with "Notifications and alerts" as its last label: at rest and with that label showing, the page doesn't scroll sideways.
5. Rest the mouse on an item and turn the wheel until the dock is gone from under it: every `-scale` is 1 again and no label shows.
6. With a root font size of 32 px, the label stands 6 px beyond the grown icon.
7. In print media every label is visible and nothing is transformed.

#### Examples and docs
- **Usage:** a Dock with two links, each with an icon from `lucide-react`.
- `dock-app-navigation`, **"App navigation"**: five links, one current.
- `dock-tools`, **"Tools"**: buttons, `role="group"`.
- **Notes:** "Placing it", "Room around it", "How many items", from the edge cases above.
- **Keyboard table:** Tab: moves to the next item. Enter: opens the link or presses the button. Space: presses a button. Escape: hides the label.
- **Accessibility:** "Dock is a named navigation landmark with a list of links. Each label is the item's real name: it shows on hover and on keyboard focus, and is always visible on phones, on tablets without a mouse, and in narrow windows. Every target is at least 44 pixels. Mark the page you are on with `aria-current`."
- **Motion:** "Icons grow with transforms only, so nothing around the dock moves. With reduced motion nothing grows: the label and the lamp still show."

#### Not chosen
- **Changing widths:** a layout on every frame.
- **Scaling each icon alone:** they overlap, and the one you click may be its neighbour.
- **A bar that doesn't grow:** the end icons hung outside it.
- **Stretching one background with `scaleX`:** the corners went oval.
- **Smoothing the pointer:** at speed the lens ran 30 px behind, and the wrong icon was biggest.
- **A 4 px gap between items:** once grown, it became a dead strip where clicks did nothing.
- **One pool of light sliding under the icons:** spilled out at the ends. A lamp for each item also has a use: it marks the current page.
- **`role="toolbar"` with arrow keys:** it would hide all but one item from Tab.
- **Vertical docks:** a second set of sums and label rules for a rare need.
- **1.6 as the default:** the grown icon touched the top edge of the bar, neither inside it nor breaking out.
- **A solid lamp under every item near the pointer:** two or three bars were lit at once, and nothing said which was the current page.
- **Giving the two halves the bar's shadow:** with our small shadow it made no difference, and with a large one the corners were doubled at rest and a hard edge showed when grown.
- **The pointer's label on top of the focused one:** it would cover part of the name that has to stay.

### 6.17 Border Beam (`border-beam`)

#### Purpose

A light that travels around the edge of a card or button at an even speed, and falls softly on the surface as it passes. People will use it to mark one card out of several (the recommended plan), a main button, or a panel that is busy.

#### Props

```ts
export interface BorderBeamOwnProps {
  /** Colours from the head of the light to the end of its tail, any number. Default: the theme's cobalt, coral and sun glows. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the light where it is. Default `1`:
   * 140 pixels a second, the same on every side.
   */
  speed?: number | undefined;
  /** Length of the light along the border, in pixels, from 20 to 620. Never more than 40% of the way round. Default `140`. */
  length?: number | undefined;
  /** Thickness of the lit line, in pixels, from 1 to 20. Default `2`. */
  width?: number | undefined;
  /** Holds the light where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
}
export type BorderBeamProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> & BorderBeamOwnProps;
```

- **Root:** a `span`, so it is valid inside a button. `data-glowyx-border-beam`, `aria-hidden="true"`. No children, and our props go last, as in Aurora.
- **Placement:** a direct child of the element it outlines, which needs `position: relative`. Put it last. It is absolutely positioned, so it takes no part in the card's flex layout or its `gap`.
- **Why each prop:** `colors` for a brand; `speed` and `width` for loudness; `length` because a small button wants a shorter light than a wide panel; `paused` because it never ends.
- **`speed` counts from pixels per second, not from seconds a lap.** Seconds a lap would make a big card's light race and a small card's crawl.
- **Ranges:** `within(length, 20, 620, 140)` and `within(width, 1, 20, 2)`, before anything is worked out from them. 620 px is what 32 lights reach, 20 px apart.

#### Structure and values

```
span[data-glowyx-border-beam][data-paused?][aria-hidden]   same box and radius as the host
├─ span[data-border-beam-spill]   clipped to the host's shape: 3 large, faint lights
│  └─ i[data-border-beam-light] × 3
├─ span[data-border-beam-ring]    masked to a ring `width` px thick: 10 small, bright lights
│  └─ i[data-border-beam-light] × 10
└─ <style>
```

All lights run the same path, one behind another. The mask shows only the part of the ring lights that lies on the border, so the line follows the CSS shape exactly, whatever the corners are.

**Classes on the root:** `glowyx pointer-events-none absolute inset-0 rounded-[inherit] forced-colors:hidden print:hidden`. The pieces inside have no class, so they need no mark.

**CSS in the `<style>`** (no character React 18 escapes; keep `-webkit-` first):

```css
[data-border-beam-ring]{--glowyx-border-beam-size:var(--glowyx-border-beam-ring-size,40px);position:absolute;inset:0;box-sizing:border-box;border-radius:inherit;padding:var(--glowyx-border-beam-width);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}
[data-border-beam-spill]{--glowyx-border-beam-size:var(--glowyx-border-beam-spill-size,120px);position:absolute;inset:0;border-radius:inherit;overflow:hidden}
[data-border-beam-light]{position:absolute;left:0;top:0;width:var(--glowyx-border-beam-size);height:var(--glowyx-border-beam-size);
  margin:calc(var(--glowyx-border-beam-size) / -2);border-radius:50%;
  background:radial-gradient(closest-side,var(--glowyx-border-beam-color),transparent);
  opacity:var(--glowyx-border-beam-alpha);transform:translate(0,var(--glowyx-border-beam-rest));will-change:transform}
[data-border-beam-spill] [data-border-beam-light]{background:radial-gradient(closest-side,var(--glowyx-border-beam-color),
  color-mix(in oklab,var(--glowyx-border-beam-color) 38%,transparent) 45%,transparent)}
```

**The lights.** `t` is a light's place in the tail: 0 at the head, 1 at the end. Rendered on the server from props alone.

| | Ring | Spill |
|---|---|---|
| How many | `n = min(ceil(length / 16) + 1, 32)`: 10 by default | `m = max(ceil(length / 70) + 1, 3)`: 3 by default |
| `t` of light `i` | `i / (n - 1)` | `0.05 + 0.9 * i / (m - 1)` |
| Opacity (`--…-alpha`) | `1 - 0.85 * t` | `0.2 - 0.08 * i / (m - 1)` |
| Size | 40 px | 120 px |
| Rest (`--…-rest`) | `length * t` px | `length * t` px |

Write `--…-rest` with one decimal, `` `${Number((length * t).toFixed(1))}px` ``, and `--…-alpha` with three, `Number(alpha.toFixed(3))`: the first two rests of the ring are `0px` and `15.6px`, and its last alpha is `0.15`.

**Colour of a light** (`--…-color`): find the two neighbours in `colors` at `t`, ease the fraction, mix in OKLab. The easing keeps most of the tail in pure colours and the muddy blend between cobalt and coral short.

```ts
function colorAt(colors: readonly string[], t: number): string {
  const x = t * (colors.length - 1);
  const i = Math.max(0, Math.min(Math.floor(x), colors.length - 2));
  const k = x - i;
  const from = colors[i] as string;
  const to = colors[i + 1] ?? from;
  return `color-mix(in oklab, ${to} ${Math.round(k * k * (3 - 2 * k) * 100)}%, ${from})`;
}
```

**Pace:** linear, `140 * rate` px/s, clockwise, with `const { rate, stopped } = useSpeed(speed, paused)`. A 420 × 122 card takes 7.5 s a lap, a 100 × 40 pill 1.7 s.

**Contrast** of text under the brightest point of the spill, read from pixels over a whole lap:

| | On plain card | Worst moment, light | On plain card | Worst moment, dark |
|---|---|---|---|---|
| `card-foreground` | 18.8 | **14.7** | 16.9 | **12.7** |
| `muted-foreground` | 6.8 | **5.4** | 7.7 | **5.8** |

#### Behaviour

Web Animations. The path is a list of points along the middle of the ring, each with its distance from the start. Those distances become keyframe offsets, so equal time is equal distance.

`useAttach` builds it on the root, and a `ResizeObserver` runs `build()` again. **Watch the host, not the root:** `observe(root.offsetParent ?? root.parentElement, { box: "border-box" })`. `build()` changes the root's `inset`. If the root were watched, a beam mounted in a closed tab or dialog and then shown would make the browser report "ResizeObserver loop completed with undelivered notifications": as a page error in WebKit, and as an `error` event of the window in Chromium and Firefox.

`build()`:

1. **Find the host:** `root.offsetParent`. If there is none (`display: none`), stop.
2. **Reach the border.** `inset-0` ends inside the host's border. Set `root.style.inset` to minus the host's four computed border widths, so the light lies on the border line itself. If the host's computed `overflow-x` is not `visible`, use `inset: 0` instead: the host would clip the light away, so it runs just inside the line.
3. **Read** `w = offsetWidth`, `h = offsetHeight` and the root's four computed corner radii (inherited from the host). Stop if either size is 0.
4. **Trace** the path. This covers pixel and percentage radii, elliptical corners, four different corners, square corners and `rounded-full`. Call it with `min(width, w / 2, h / 2)`, so the path keeps its shape in a tiny box:

```ts
type Corner = [x: number, y: number];

/** Points along the middle of the ring, clockwise from the middle of the top-left corner, with the distance to each. */
function trace(w: number, h: number, corners: [Corner, Corner, Corner, Corner], width: number) {
  const [tl, tr, br, bl] = corners;
  // CSS shrinks radii that don't fit, all by one factor.
  const fit = Math.min(
    1,
    w / (tl[0] + tr[0] || 1),
    w / (bl[0] + br[0] || 1),
    h / (tl[1] + bl[1] || 1),
    h / (tr[1] + br[1] || 1),
  );
  const m = width / 2;
  const inner = ([x, y]: Corner): Corner => [Math.max(0, x * fit - m), Math.max(0, y * fit - m)];
  const [a, b, c, d] = [inner(tl), inner(tr), inner(br), inner(bl)];
  const points: Corner[] = [];
  const arc = (cx: number, cy: number, [rx, ry]: Corner, from: number, to: number) => {
    // A point about every 9 px.
    const n = rx && ry ? Math.max(2, Math.ceil((Math.max(rx, ry) * (to - from)) / 90 / 6)) : 0;
    for (let i = 0; i <= n; i++) {
      const angle = ((from + (to - from) * (n ? i / n : 0)) * Math.PI) / 180;
      points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
    }
  };
  arc(m + a[0], m + a[1], a, 225, 270);
  arc(w - m - b[0], m + b[1], b, 270, 360);
  arc(w - m - c[0], h - m - c[1], c, 0, 90);
  arc(m + d[0], h - m - d[1], d, 90, 180);
  arc(m + a[0], m + a[1], a, 180, 225);

  let lap = 0;
  const at = points.map(([x, y], i) => {
    const before = points[i - 1];
    if (before) lap += Math.hypot(x - before[0], y - before[1]);
    return lap;
  });
  return { points, at, lap };
}
```

   A computed radius is `"20px"`, `"20px 10px"`, `"50%"` or `"50% 30%"`: split on the space, take percentages of `w` for x and `h` for y, and treat anything unreadable as 0.
5. **Fit the light to the box.** With `side = min(w, h)`: `tail = min(length, 0.4 * lap, (n - 1) * min(40, side) / 2)`. On the root, set `--glowyx-border-beam-ring-size` to `min(40, side)` px, so a light on the top edge never lights the bottom one, and `--glowyx-border-beam-spill-size` to `min(120, tail)` px.
6. **Animate** every light with the same keyframes, `{ transform: "translate(Xpx,Ypx)", offset: at[i] / lap }` (the last offset is exactly 1), and `{ duration: lap / (140 * rate) * 1000, iterations: Infinity, delay: -(1 - t * tail / lap) * duration }`. The delay alone holds each light's place, so all of them share one `currentTime`.
7. **Play or pause them all.** A new animation starts by itself, so a build while paused must end by pausing: `build()` ends in the same `settle()` that a change of `paused` calls. It reads what is wanted from a ref.

What happens when:

- **Start:** at time 0 the head is on the top-left corner and the tail runs down the left side. That is also the CSS rest pose, so the server's still picture simply starts to move. The step between the two is about 8 px where the left side is longer than the light. Where it is shorter, the light bends round the corner: 28.6 px on a 420 × 122 card, and 22 px on a 104 px circle.
- **Resize, or a change of `rate`, `length`, `width`:** note `progress = currentTime % duration / duration`, cancel, build again, set `currentTime = progress * newDuration`. The light keeps its share of the lap. A change of `colors` is a plain render, and so is a `speed` of 0, because `rate` then stays as it was.
- **Pause and resume:** `const running = useRunning(ref, stopped); const reduced = useReducedMotion(); const moving = running && !reduced;`. `settle()` calls `play()` on every light in the same task when `moving`, else `pause()`. The attribute is `pausedValue(stopped, running)`; alone it stops nothing here, because CSS doesn't reach script-made animations.
- **Hidden** (`display: none`): it counts as off-screen, so the lights are paused.
- **A root replaced through `render`:** `useAttach` lets go of the old lights and builds the new ones at the same place of the lap.
- **Unmount and StrictMode:** the cleanup disconnects the observer, saves the progress in a ref and cancels the animations. The second run carries on.
- **A corner radius that changes without a change of size** (a class swapped at the same width) is picked up at the next build. Until then the line is still the right shape; only the pace on the corners is slightly off.

#### Without motion or script, off screen, paused, forced colours, print

- **Reduced motion:** the light rests on the top-left corner. It is built as usual and never played, so on circles too it sits exactly on the edge. CSS alone gives almost the same picture before hydration.
- **No script:** the same rest pose, 1 px inside the border.
- **Off-screen, hidden tab, `paused`, `speed` 0:** stops where it is and goes on from there.
- **Forced colours, print:** hidden. The host's own border stays.

#### Assistive tech and keyboard

Decoration: `aria-hidden`, no focus, no pointer events. If the beam means something ("recommended", "working"), say so in text; the light must not be the only sign.

It can't cover a focus ring, which is drawn outside the host's edge.

#### Edge cases

- **Shapes to cover:** 420 × 122 and 170 × 240 cards, a 104 px circle, a 40 px pill, corners of 48/0/24/8 px, a 640 × 44 strip, a card with `overflow: hidden`. All of these came out right.
- **Host that scrolls** (`overflow: auto`): the beam would scroll away with the content. Put it on a wrapper around the scroller.
- **Host without `position: relative`:** it finds the nearest positioned ancestor. The docs say so first.
- **Several on one page:** each is separate. Cards of the same size run in step, which looks mechanical, so the docs advise lighting one card in a group.
- **On a cobalt button** the cobalt head hardly shows. Pass lighter `colors`.
- **Under 40 px high:** the lights shrink with the box. Below about 16 px there is nothing worth outlining.
- **Right-to-left:** no change. It runs clockwise.

#### Cost

On a quiet page and a CPU slowed four times: 1 to 2.2 ms of main thread a second for one beam, no layouts and no style recalculations; 0.3 ms/s while paused. Aurora takes 0.8 to 1.2. Having no blur, it draws much faster than Aurora. On a page that already runs script every frame, its 13 animations cost two to three times what Aurora's three do.

#### Tests

Unit, beside the shared contract (§8.2) with `continuous` and `decorative`, and with `recordAnimate()` (§9.2):

- 13 lights by default, in the glow colours with fallbacks. `length={400}` gives 26 ring lights and 7 spill lights, `length={1000}` 32 and 10, `length={0}` 3 and 3, `length={NaN}` the default. One colour and an empty array both work.
- `width={0}` sets `--glowyx-border-beam-width` to 1 px, `width={60}` to 20 px, `width={NaN}` to 2 px.
- For a 400 × 200 box with 20 px corners, distance between keyframes divided by offset between keyframes is the same, within 1%, for every pair that is apart. (Corners that touch give two keyframes at the same place.) Again for `50%` corners and for `9999px`.
- A host with a 1 px border gives `inset: -1px`; with `overflow: hidden`, `0`.
- `paused`: `pause()` was called on all 13. `triggerResize(host)` while paused: 13 new ones, every one paused, at the same share of the lap.
- The host is observed and the root is not, also after `render` changes from one tag to another.
- Reduced motion: `play` is never called. Unmount: `cancel` is called on every animation.
- `speed={2}` halves the duration of a lap. From there to `speed={0}`: all 13 are paused, and nothing is built again.
- Without `animate` it rests, with no error.

`recordAnimate`'s animations have no `effect`, so keep a lap's duration in a variable beside them and don't read it back.

Real browser:

1. The shared pause check (§8.3), again after a resize.
2. A beam mounted inside `display: none` and then shown gives no page error and no `error` event of the window.
3. The pace: on a wide card and a pill, step one light's animation through equal parts of a lap and compare the distances moved. Take as many parts as the box's width and height add up to in pixels, 400 at most: Firefox rounds a box to a sixtieth of a pixel, so a step must not be much shorter than 2 px. They must be within 5% of each other. Skip a square corner, where the straight-line distance is short by nature.

#### Examples and docs

- `border-beam-recommended-plan`, **"Recommended plan"**: a `Card` with `className="relative"`, a plan's title, price line and button, and `<BorderBeam paused={paused} />` last. A Badge in the header says "Recommended". The pause button (§4.14) stands below the card.
- `border-beam-button`, **"Button"**: an outline `Button` with `className="relative"` and `<BorderBeam length={64} paused={paused} />`, and the pause button below it.
- **Description:** "A light that travels around the edge of a card or button."
- **Usage:** a `Card` with `style={{ position: "relative" }}`, a `CardHeader` with a `CardTitle`, and `<BorderBeam />` last.
- **Accessibility:** "Decorative: hidden from assistive tech, and clicks pass through it. If the light means something, such as a recommended plan, say it in text too."
- **Motion:** "Its lights move with transform only, around a path measured from your element, so the pace is even on every side and corner. When it is still from the start, the light rests on the top-left corner." Then the shared `pausesNote` (§5).
- **Note, "Where it goes":** "Put it last inside the element it outlines, which needs `position: relative`. The code above sets that in `style`, which works in any project. With Tailwind, `className="relative"` does the same. The light takes the element's corners by itself. If the element hides its overflow, the light runs just inside the border."

#### Not chosen

- **One small square of a two-colour gradient on a bare ring:** the look known from another library. Ours is a tail of separate lights in the theme's three colours, and it lights the surface it passes.
- **`offset-path: inset()`, `rect()` or `border-box`:** need Chrome 116 and Safari 18.
- **`offset-path: path()`:** works at the floor, but `offset-distance` runs on Chromium's main thread, and it needs the same measuring.
- **A rotating conic gradient behind a ring mask:** turns at an even angle, so the light races along the long sides of a wide card.
- **An SVG `rect` with a moving dash:** one radius for all corners, a hard-ended dash instead of a fading tail, and a repaint every frame.
- **Three separate patches of glow in the spill at a smaller size:** on the 640 × 44 strip they read as spots. That is why the spill's size follows the tail.
- **Props for direction, delay and a second light:** nothing we tried needed them.

### 6.18 Marquee (`marquee`)

#### Purpose

A row of your own content that scrolls without end, slows to a stop under the pointer, and brings any link you tab to into view. For logo rows, quotes and short announcements.

Its one idea is weight: it glides to rest and picks up again instead of freezing.

#### Props

```ts
export interface MarqueeOwnProps {
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less does what `paused` does. Default `1`: 40
   * pixels a second, however much the row holds.
   */
  speed?: number | undefined;
  /** Space between items, in pixels, from 0 to 1000. Default `48`. */
  gap?: number | undefined;
  /** Width of the soft fade at each end, in pixels, from 0 to 1000 and up to 12% of the row. `0` for none. Default `64`. */
  fade?: number | undefined;
  /** Moves towards the end of the line instead of the start. Default `false`. */
  reverse?: boolean | undefined;
  /** Stops the row and lets people scroll it by hand. Give them a button that sets it: hovering alone is not enough. Default `false`. */
  paused?: boolean | undefined;
}
export type MarqueeProps = Omit<useRender.ComponentProps<"div">, "ref"> & MarqueeOwnProps;
```

- **Root:** a `div`, `data-glowyx-marquee`. **`children`** are the items: anything, links and buttons included. Each direct child is one item, and `gap` goes between them.
- **Why each prop:** `speed` and `gap` always need tuning. `fade` goes to 0 inside a bordered box. `reverse` makes two rows pass each other. `paused` because it never ends.
- **`speed` counts from pixels per second, not from seconds a loop,** so the pace doesn't change when an item is added.
- **`const { rate, stopped } = useSpeed(speed, paused)`.** `stopped` is `true` with `paused` and with a `speed` of 0 or less. Below, "paused" means either.
- **Ranges:** `within(gap, 0, 1000, 48)` and `within(fade, 0, 1000, 64)`.
- **No prop to turn the hover stop off.** A row that keeps moving under the pointer is hard to click.

#### Structure and values

```
div[data-glowyx-marquee][data-paused?][data-still?]
├─ div[data-marquee-track]                      the only thing that moves
│  ├─ div[data-marquee-group]                   the caller's children
│  └─ div[data-marquee-group][data-marquee-copy][aria-hidden="true"]  × (copies - 1)
└─ <style>
```

The root has two forms:

| | When | What it is |
|---|---|---|
| **Running** | after hydration, not paused | `overflow-x: clip`, soft ends, the track animates. Hover, focus, being off-screen and a hidden tab only hold the animation |
| **Still** (`data-still`) | on the server and before hydration (`data-still=""`), and as long as it is paused (`data-still="hand"`) | a row people scroll by hand. No animation at all |

| Piece | Tailwind classes |
|---|---|
| Root | `glowyx relative box-border w-full contain-inline-size pt-3 pb-[calc(12px-var(--glowyx-marquee-bar,0px))] motion-reduce:overflow-visible focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring`, plus `overflow-x-clip` when running, or `overflow-x-auto overflow-y-hidden scroll-px-4` when still |
| Track | `glowyx flex w-max motion-reduce:w-full` |
| Group | `glowyx box-border flex shrink-0 items-center gap-(--glowyx-marquee-gap) px-[calc(var(--glowyx-marquee-gap)/2)]` and `motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-[calc(var(--glowyx-marquee-gap)/2)]` |
| Copy | also `select-none motion-reduce:hidden` |

- **Mask,** in the `<style>`, with and without `-webkit-`: `linear-gradient(to right, transparent, #000 F, #000 calc(100% - F), transparent)` with `F = min(var(--glowyx-marquee-fade), 12%)`. At 320 px that is 38 px, not 64. There is no mask while paused, while a focus ring shows, under reduced motion or in forced colours. `MASK` below stands for it.
- **`contain-inline-size` is not optional.** The track is thousands of pixels wide. In a grid or flex parent the root would grow to fit it, measure itself wider and add copies until the cap: 51,920 px wide in one trial. With it, the row takes its parent's width.
- **`box-border` on the groups too.** Under reduced motion a group has a full width and padding. On a page without a reset it would be one `gap` wider than the row.
- **12 px of padding above and below** leaves room for a focus ring (5 px) and a card's shadow, and for the scrollbar: when it appears, the bottom padding gives up as many pixels as the bar takes, so pausing moves nothing below the row.
- **The scrollbar** shows only while paused: 6 px, in `--input`, which has 3:1 against the page. A person with an ordinary mouse has no other way to move the row. Before hydration it stays hidden, so its arrival can't shift the page.
- **Half a gap at each end of a group** makes the seam the same width as every other space.

`<style>`:

```css
@keyframes glowyx-marquee-scroll{to{transform:translateX(var(--glowyx-marquee-shift))}}
@media (prefers-reduced-motion: no-preference){
[data-glowyx-marquee]:not([data-still]) [data-marquee-track]{animation:glowyx-marquee-scroll 60s linear infinite;
  animation-direction:var(--glowyx-marquee-direction,normal)}
@media (forced-colors: none){[data-glowyx-marquee]:not([data-still=hand]):not(:has(:focus-visible)){-webkit-mask-image:MASK;mask-image:MASK}}}
[data-glowyx-marquee][data-paused] [data-marquee-track]{animation-play-state:paused}
[data-glowyx-marquee]{scrollbar-width:none}[data-glowyx-marquee]::-webkit-scrollbar{display:none}
[data-glowyx-marquee][data-still=hand]{scrollbar-width:auto}
[data-glowyx-marquee][data-still=hand]::-webkit-scrollbar{display:block;height:6px}
[data-glowyx-marquee][data-still=hand]::-webkit-scrollbar-thumb{border-radius:9px;background:var(--input,oklch(0.65 0.015 265))}
@supports not selector(::-webkit-scrollbar){[data-glowyx-marquee][data-still=hand]{scrollbar-width:thin;scrollbar-color:var(--input,oklch(0.65 0.015 265)) transparent}}
@media (forced-colors: active){[data-glowyx-marquee][data-still=hand]::-webkit-scrollbar-thumb{background:ButtonText}}
```

`scrollbar-width: auto` is there because Chromium ignores `::-webkit-scrollbar` on an element with any other value. The `data-paused` rule comes after the animation rule, which would reset it.

The root's style sets `--glowyx-marquee-gap`, `--glowyx-marquee-fade`, `--glowyx-marquee-direction` (`normal` or `reverse`), `--glowyx-marquee-shift` and `--glowyx-marquee-bar` (the scrollbar's height, 0 unless paused).

#### Behaviour

**Measuring.** Everything is counted from the row's **start edge**, where the first group rests. A caller may give the root padding or a border, and neither may shift the row.

```ts
/** Where the first group rests, how far it is from there to the row's far end, and the scrollbar's height. */
function measureRow(root: HTMLElement) {
  const css = getComputedStyle(root);
  const px = (value: string) => Number.parseFloat(value) || 0;
  const rtl = css.direction === "rtl";
  const box = root.getBoundingClientRect();
  const padding = px(rtl ? css.paddingRight : css.paddingLeft);
  const borders = px(css.borderTopWidth) + px(css.borderBottomWidth);
  return {
    rtl,
    start: rtl
      ? box.right - px(css.borderRightWidth) - padding
      : box.left + px(css.borderLeftWidth) + padding,
    width: root.clientWidth - padding,
    bar: Math.max(0, Math.round(root.offsetHeight - root.clientHeight - borders)),
  };
}
```

**Covering any width.** A `ResizeObserver` watches the root and the first group. `C` is the `width` above, `W` the width of the first group. `copies = clamp(ceil(C / W) + 1, 2, 100)` counts all groups, the first included, while the row runs. While it is still, only the groups in view are kept: `clamp(ceil((moved + C) / W), 1, 100)`. Scrolling then ends with the last real item, or with the repeats that were already in view when it stopped, instead of running on through whole copies. In a resize while it is still, `moved` in this sum is the scroll position itself, `Math.abs(root.scrollLeft)`: somebody may have scrolled further than one group. The shift is `-100 / copies` percent of the track, which is exactly one group; in right-to-left it is positive. The server renders two groups and `-50%`.

`copies`, the direction, "still" and "hydrated" are one state object, rendered together, so the shift always matches the number of groups. With no width (no children, or `display: none`) nothing changes.

**One knob for speed: `playbackRate`.** The CSS animation is always 60 s long. Script finds it with `track.getAnimations()` by `animationName` and sets

`playbackRate = rate * 40 * 60 / W * pace`

A change of rate never moves the row, so new content, a late font or a new `speed` can't make it jump. Set it from the observer's callback as well as on prop changes: hiding and showing the element makes a new animation, at rate 1.

**Pause: from moving to scrolled, and back, without a jump.** `moved` is how far the first group has gone past the row's start edge, modulo `W`: `start - group.left`, or `group.right - start` in right-to-left, with `group` its `getBoundingClientRect()`. The sum is the same whether the animation or the scroll position put it there. Two layout effects do the change, so both renders land before the browser paints:

1. **When `stopped` changes** (and once at hydration), the page still shows the old form. Read `moved` into a ref, set `pace` to 0, then set the state: still or not, and the number of groups.
2. **When "still" has changed,** put the row back at `moved`:
   - now still: `scrollTo({ left: moved, behavior: "instant" })`, negative in right-to-left. `instant`, because a page may set `scroll-behavior: smooth`. Then measure `bar`.
   - now running: `scrollLeft = 0`, find the new CSS animation, `currentTime = p * 60000` with `p = moved / W`, or `1 - moved / W` in reverse, at most 0.99999, and set its rate.

So the row goes on from wherever the person scrolled to, and hydration from wherever they scrolled before the script came. The row moves by 0.4 px at most in Chromium, 0 in Firefox and 1 px in WebKit, which scrolls in whole pixels. React 18 warns about `useLayoutEffect` on the server, so `useEffect` takes its place there, chosen once at module scope with `typeof document`, which touches nothing.

The server's form is also what fixes `reverse` before hydration: a reversed animation held at its start shows the copy and puts the real items where no scrolling reaches them. With no animation the first item is simply first.

**Slowing and starting.** `pace` is a ref, 1 at full speed. It starts at 0, so the row also glides off after hydration and after a pause.
- `held` is true while a mouse or pen is over the row, or while keyboard focus is inside it.
- When `held` changes, `useFrame` moves `pace` in a straight line to 0 over 0.45 s, or to 1 over 0.6 s. It covers about 9 px while stopping. Reversing half-way starts from the current `pace`. It runs only while the row is running and has not reached its goal.
- At 0 the frame loop ends and the root gets `data-paused`.
- **Never set `playbackRate` to 0.** In Chromium, an animation at rate 0 that is then paused is drawn at its first frame, and the row jumps by up to 51 px. Never go below `pace` 0.001, and let `data-paused` stop it.
- `data-paused` is `pausedValue(stopped, running && !resting)`, with `running = useRunning(ref, stopped)` and `resting` while the row is held with `pace` at 0. `paused` stops the row at once, with no glide: someone who presses Pause expects that. A row that is still held when "Resume motion" is pressed stays at rest until the pointer or focus leaves.

| | Pointer | Keyboard focus |
|---|---|---|
| Starts holding | `pointerenter`, unless `pointerType` is `touch` | `focusin` in the first group, when the target matches `:focus-visible`. `pace` goes straight to 0 |
| Stops holding | `pointerleave` | `focusout`, when focus leaves the row, or `focusin` in the first group, when the target doesn't match `:focus-visible` |

`:focus-visible` matters. A link clicked with the mouse keeps focus, and the row would never start again. So every `focusin` in the first group asks anew: after tabbing to one link and clicking another, the row goes on when the pointer leaves. If the focused item is removed no `focusout` comes, so check in the `MutationObserver` below that the document's active element is still inside.

**Bringing the focused item into view.** Tab can land on a link that has scrolled out of sight. On that `focusin`, if the target is in the first group:

1. Take the item (the group's direct child that holds the target). If it is wider than `C` less 32 px, take the target itself.
2. If it already lies at least 16 px inside both ends, do nothing.
3. Otherwise work out how far the row must have moved for it to sit 16 px inside the nearer end. With `x` the item's distance from the group's start edge, `iw` its width and `now` the distance moved so far, not modulo `W`: `d = now < lo ? lo : hi`, where `lo = x + iw + 16 - C` and `hi = x - 16`, kept between 0 and `W - 1`. In right-to-left, measure `x` from the right edges.
4. Set `currentTime = (floor(currentTime / 60000) + p) * 60000`, with `p = d / W`, or `1 - d / W` in reverse, and at most 0.99999.

While the row is still, step 4 is a `scrollTo` to `d` instead. It is needed there too: browsers don't scroll for a link that is already partly in view, so it would stay cut in half.

The fade is off while the focus ring shows, so the item is never dimmed.

`overflow-x: clip` while it runs, not `hidden`. Browsers scroll a `hidden` box to show a focused link, and the row stays pushed aside, by hundreds of pixels in all three engines. A `clip` box can't scroll.

**Copies: hidden from assistive tech and Tab, alive for the mouse.** `inert` alone looks right and is wrong. It also kills the mouse, so half the logos on screen would be links and the other half dead, looking the same.

- **Focus never stays in a copy.** A mouse press focuses even `tabIndex={-1}`, and a dialog opened from a copy hands focus back to it. On `focus` with the target in a copy, find the element at the same index among all elements of the first group. If it is the same kind of element, call `focus({ preventScroll: true })` on it (without `preventScroll` when the row is still and the focus is visible). The click still reaches the copy, the row doesn't stop, because focus from a mouse is not `:focus-visible`, and Tab goes on from there. After a key press, as when Escape closes a dialog, the real item takes focus, is brought into view and the row stops.
- **Copies can't be selected** (`select-none`), so select-all and copy give each item once. Dragging over a copy selects nothing; while paused that is at most the repeats at the end of the view.
- Copies are always `aria-hidden="true"`, and the server renders them `inert="inert"`, so nothing is wrong before hydration.
- After mount, and from a `MutationObserver` on the track (`childList`, `subtree`, attributes `tabindex`, `href`, `disabled`), set `tabIndex = -1` on every element in a copy whose `tabIndex` is 0 or more.
- Then render the copy without `inert`: `inert: live ? undefined : "inert"`, held in a `Record<string, unknown>`. Only the string works in both React versions.
- **Keep `inert`** on a copy that holds something `tabIndex` can't silence: `iframe, object, embed, audio[controls], video[controls], [contenteditable]`, or any custom element (a hyphen in its name).
- This holds in StrictMode with React 18.2 and 19: a changed `tabIndex`, an added button and an added `iframe` are each handled, and an `onClick` on a copy runs.

**Unmount, StrictMode, a root replaced through `render`:** `useAttach` disconnects the observers, and `useFrame` cancels its frame. The CSS animation goes with its element.

**Changing `reverse` in mid-flight** would mirror the position. Set `currentTime = (floor(i) + 1 - (i - floor(i))) * 60000`, with `i = currentTime / 60000`, in a layout effect. It turns on the spot.

#### Without motion or script, off screen, paused, forced colours, print

- **Reduced motion:** the row becomes a centred block that wraps, with every item visible once and no copies, fade or movement. All CSS, so it holds before hydration. This was chosen over a scrolling strip because nothing is hidden, and nothing has to be scrolled, focused or named. The block is taller than the row; a page that can't take that can restyle it under the same media query.
- **No script:** the still form: a row that can be scrolled by touch, wheel or trackpad, and by tabbing to its links. The scrollbar is hidden, to avoid a shift at hydration.
- **`paused`, `speed` 0:** the still form, with a thin scrollbar and no fade, starting exactly where the row stopped. Every item can be scrolled fully into view, at 1024 and 320 px and in both writing directions.
- **Off-screen, hidden tab:** stands still and goes on from there.
- **Forced colours:** it still moves. The fade is removed, so no text is dimmed. The scrollbar takes the system's button text colour.
- **Print:** as on screen, cut off at the row's ends. Under reduced motion every item prints.

#### Assistive tech and keyboard

- Screen readers meet each item once, in order. There is no role and no live region: nothing is announced as it moves.
- The row has no name of its own. Put a heading, or a line that says what it holds, before it.
- **While paused, the row is a Tab stop when it has to be:** `tabIndex={0}` if it scrolls and nothing in the first group can take focus, as with quotes. The arrow keys then scroll it, and a ring shows inside its edge. Otherwise `tabIndex={-1}`: Firefox makes every scroller a Tab stop, which would put a nameless stop before the links. There is no `tabIndex` while it runs or under reduced motion.
- For a row of words, pass `role="group"` and `aria-label`, so that stop has a name. Both reach the root as native props.
- **Tab** goes through the real items in order and never into a copy. The row stops, and the focused item is brought into view with its whole ring showing.
- Content that can't take focus, such as quotes, keeps moving for a keyboard user until they press the pause button. Then the row can be scrolled with the arrow keys.
- Links are reached with Tab in Safari only if the person has turned that on, as on any page.
- **2.2.2 needs a control.** Hover and focus only stop the row while they last, touch can do neither, and W3C says that is not a mechanism. The first example has the button.
- axe finds nothing on the running row, the paused row or a burst.
- Text passes through the fade at each end while the row runs. If each word must stay at full contrast, set `fade={0}`.

#### Edge cases

- **No children:** an empty 24 px strip. **One item:** repeated to fill the row, with one `gap` between.
- **Hundreds of items:** 300 links run at no extra cost. They are all in the DOM twice. For a keyboard user 300 links are 300 Tab stops, so offer a skip link past a long row.
- **Content shorter than the row, paused:** the repeats in view stay, so nothing moves or disappears on Pause. The row can be scrolled to the end of the last repeat, and has a scrollbar and, for words, a Tab stop.
- **One item wider than the row:** works. With reduced motion it must be able to wrap, so avoid `whitespace-nowrap` on a long sentence.
- **Items of different heights** are centred. For cards of one height: `className="[&_[data-marquee-group]]:items-stretch"`, or without Tailwind `[data-glowyx-marquee] [data-marquee-group]{align-items:stretch}` in the page's CSS.
- **320 px:** the row can't widen the page.
- **Padding and borders on the root** don't shift the row on Pause. Padding at its start that is wider than half a `gap` shows an item vanish there once a loop, so put such padding on a wrapper. A vertical padding of the caller's takes the place of ours, and with it the room for the scrollbar.
- **Right-to-left:** the row starts at the right and moves right. The direction is read from the root's computed style in the observer's callback, so switching `dir` on a live page takes effect at the next resize.
- **The parent needs a width.** In a shrink-to-fit parent (`w-fit`, `inline-flex`) the row has no width of its own to offer, and is empty.
- **Each copy is a second React instance** of the children, with its own state. Don't put form fields, elements with an `id`, or players in a Marquee. The docs say so.
- **A scrolling box inside an item:** its copy can still be reached with Tab in Chromium and Firefox, which make scrollers focusable without a `tabIndex`. Avoid it.
- **When the parent grows,** a new copy may arrive a frame late. The end it fills is under the fade.
- **Inside a scrolling panel, several on one page:** independent; each stops when out of view.

#### Cost

On a quiet page and a CPU slowed four times: 2.0 to 2.3 ms of main thread a second for three rows of links and cards, no layouts and no style recalculations; 0.4 ms/s while paused. Each row is one animation, whatever it holds.

#### Tests

Unit, beside the shared contract (§8.2) with `continuous`:

- The children appear once outside `aria-hidden`, so `getAllByRole("link")` finds each link once. Server HTML has two groups, the second with `aria-hidden="true"` and `inert`, and the root has `data-still` and `overflow-x-auto`.
- After mount no element in a copy has a `tabIndex` of 0 or more, including after a re-render that adds a link. This happens in a `MutationObserver`, so `await act(async () => {})` first. A copy with an `iframe` keeps `inert`. No React warning about `inert`.
- `speed={2}` doubles the `playbackRate`. `speed={0}` gives `data-still="hand"`, as `paused` does.
- `gap` and `fade`: -1 gives 0 px, 2000 gives 1000 px, `NaN` the default.
- `pointerenter` with `pointerType: "touch"` changes nothing; with `"mouse"` it stops after the glide, and the rate never reaches 0.
- With sizes stubbed at `C = 1000`, `W = 300`: five groups and a shift of `-20%`; after `triggerResize` with `W = 600`, three. In right-to-left, `20%`.
- `paused`: `data-still="hand"`, only the groups in view, `tabIndex` 0 for words and -1 for links. Resized while scrolled further than one group: the groups up to there stay.
- With `:focus-visible` stubbed (§9.2): focus on a link stops the row, and focus on another link that doesn't match starts it again.
- Focus put on the second link of a copy ends on the second link of the first group.
- Reduced motion: the animation is inside a `no-preference` query and copies carry `motion-reduce:hidden`.
- The root's focus outline is `focus-visible:outline-ring`, at full strength.

Browser, five checks:

1. **Pause at 320 px,** with content that can't take focus. The row doesn't move or change height, nothing is running, every item can be scrolled fully into view, Tab reaches the row and an arrow key scrolls it. Press "Resume motion": it goes on from there. Once more with a border of 4 px and a padding of 16 px at both ends, set in `style`, in both writing directions. Playwright starts Chromium with `--hide-scrollbars`: leave that flag out, or the row's height proves nothing.
2. **Tab through a row** whose content is wider than the screen. Every focused link is inside the row's box, none is in a copy, and the row stands still. After focus leaves, it moves again. Below the fold the link is in view within a frame. Once more with one item wider than the row, which has a button at each end.
3. **Click a link in a copy** and see it followed, with `document.activeElement.closest("[aria-hidden]")` null afterwards.
4. **Select all** gives each item once.
5. **Under reduced motion at 320 px,** with the prebuilt stylesheet and no base styles, the first group is no wider than the row.

#### Examples and docs

**`marquee-logos`, "Logos"**: made-up company names as links, and the pause button.

```tsx
"use client";

import { Button, Marquee } from "glowyx-ui";
import { useState } from "react";

const teams = ["Halden", "Fernmoor", "Quillet", "Ostrava", "Pikework", "Lumenry", "Tarnholt"];

export default function MarqueeLogos() {
  const [paused, setPaused] = useState(false);

  return (
    <section aria-labelledby="teams" className="w-full">
      <div className="flex items-center justify-between px-6 pb-2">
        <p id="teams" className="font-medium text-muted-foreground text-sm">
          Teams who ship with us
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="motion-reduce:hidden"
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Resume motion" : "Pause motion"}
        </Button>
      </div>
      <Marquee paused={paused}>
        {teams.map((team) => (
          <a
            key={team}
            href="#teams"
            className="rounded-lg px-1.5 py-1 font-bold text-xl focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {team}
          </a>
        ))}
      </Marquee>
    </section>
  );
}
```

Why the button is like this:
- **Before the row in the DOM,** so it is reached before the links that move. In the examples of the other loops, which hold no links that move, it stands below them.
- **The words change, and there is no `aria-pressed`.** Changing both would say "Resume motion, pressed".
- **Its name is what people read on it,** so voice control can press "Pause motion".
- **Hidden under reduced motion,** when there is nothing to pause.
- **State lives in the page,** so one button can stop every loop: pass the same `paused` to Aurora, Border Beam and the rest.

**`marquee-quotes`, "Quotes"**: two rows of small `Card`s, each row with `role="group"` and an `aria-label` ("What people say, first row"), the second with `reverse` and `speed={0.75}`, `gap={24}`, both stopped by one button before them.

**Description:** "A row of logos, quotes or links that scrolls without end."

**Usage:** a function component with the `paused` state, a `Button` that changes it and says "Pause motion" or "Resume motion", and a `<Marquee paused={paused}>` with three links. `clientUsage: true`.

**What the page says about its character:** "The row has weight. Move the pointer onto it: it glides to a stop, and picks up again when you leave." The page opens with the row of links, so people try that first. The row itself stays quiet and uncoloured on purpose: it shows other people's logos. In the showcase it stands in a layout with Beams or Grid Pattern, not alone.

- **Accessibility:** "Screen readers and the Tab key meet each item once; the repeats that fill the row are hidden from both but still work with a mouse. Tabbing to a link stops the row and brings the link into view. Stopping on hover is not enough for people who can't hover, so give the page a pause button, as in the first example. While `paused` is set the row can be scrolled by hand, so nothing in it is out of reach."
- **Motion:** "One transform moves the whole row, at the same pace however much it holds. It pauses while it is off-screen or the tab is hidden. When the visitor has asked their system for reduced motion, the items stand still and wrap onto as many lines as they need."
- **Note, "What to put in it":** "Your items are rendered more than once, so avoid form fields, players and elements with an `id`."

#### Not chosen

- **Two groups, each stretched to at least the row's width** (all CSS, nothing to measure): three logos on a wide screen end up a screen apart, and `gap` stops meaning anything.
- **`inert` on the copies:** dead links under the mouse.
- **Just freezing the row when it is paused:** whatever was past the end couldn't be read, and words under the fade stayed washed out.
- **All copies kept while paused:** people scroll on into the same items again.
- **No scrollbar while paused:** a mouse with one wheel can't move the row.
- **`cloneNode` for the copies:** clicks lose their React handlers.
- **Moving items one by one from the front to the back,** with no copies: one layer per item, and copies are needed anyway when the content is short.
- **A duration set in script instead of a rate:** the row jumps whenever its width changes.
- **`animation-play-state` on `:hover` alone:** it stops dead, which looks like a fault, and it sticks on touch.
- **A horizontal scroller under reduced motion:** needs a focus stop, a role and a name, and still hides most items.
- **`vertical`:** useful for walls of quotes, but it needs a height from the caller and its own reduced-motion layout. Left for later.

### 6.19 Click Burst (`click-burst`)

#### Purpose

A small burst of light from the point you click. Wrap it round a button, link or toggle, for moments worth marking: liked, saved, added.

#### Props

```ts
export interface ClickBurstOwnProps {
  /** Colours of the light, any number. The first flies furthest, the last stays nearest. Default: the theme's cobalt, coral and sun glows. */
  colors?: readonly string[] | undefined;
  /** Beads of light in a burst, from 0 to 60. Default `18`. */
  count?: number | undefined;
  /** How far the furthest bead flies, in pixels, from 0 to 75. Default `56`. */
  distance?: number | undefined;
  /** Set `false` for clicks that shouldn't burst, such as an unlike. Default `true`. */
  enabled?: boolean | undefined;
}
export type ClickBurstProps = Omit<useRender.ComponentProps<"span">, "ref"> & ClickBurstOwnProps;
```

- **Root:** a `span`, `data-glowyx-click-burst`, class `glowyx relative inline-flex`. **`children`:** one clickable thing. For a full-width button: `className="flex"`. Without Tailwind, set it in `style`.
- **Why each prop:** `count` and `distance` are its loudness. `enabled` because a toggle should burst when it goes on, not off. It is read as last rendered, so `enabled={!liked}` bursts on the click that likes. It isn't called `paused`, because nothing is running that could stop.
- **Ranges:** `Math.round(within(count, 0, 60, 18))` and `within(distance, 0, 75, 56)`. With a `distance` above 75 a burst could cover more than WCAG's flash limit.

#### Structure and values

Each bead is a small hard core in a soft halo of its own colour, so it reads as a spark and not as confetti. It starts as a streak and rounds into a dot as it slows. The colours come apart on the way: cobalt goes furthest, coral less, sun least.

```
span[data-glowyx-click-burst]
├─ the caller's button
├─ span[data-click-burst-layer][aria-hidden="true"]  × one per burst, only while it lasts
│  └─ i[data-click-burst-bead] × count
└─ <style>
```

**Layer:** `glowyx pointer-events-none absolute z-10 overflow-clip motion-reduce:invisible forced-colors:invisible`, with `left`, `top`, `width` and `height` inline. Rules in the `<style>`:

```css
[data-click-burst-layer]{animation:glowyx-click-burst-fade 700ms linear both}
[data-click-burst-bead]{position:absolute;left:var(--glowyx-click-burst-x);top:var(--glowyx-click-burst-y);
  width:var(--glowyx-click-burst-size);height:var(--glowyx-click-burst-size);margin:calc(var(--glowyx-click-burst-size) / -2);
  background:radial-gradient(closest-side,var(--glowyx-click-burst-color) 28%,
    color-mix(in oklab,var(--glowyx-click-burst-color) 30%,transparent) 42%,color-mix(in oklab,var(--glowyx-click-burst-color) 1%,transparent));
  animation:glowyx-click-burst-fly 700ms cubic-bezier(.16,.76,.3,1) both}
@keyframes glowyx-click-burst-fly{
  from{transform:rotate(var(--glowyx-click-burst-angle)) translateX(var(--glowyx-click-burst-start)) scale(2.6,.55)}
  to{transform:rotate(var(--glowyx-click-burst-angle)) translateX(var(--glowyx-click-burst-reach)) scale(.8)}}
@keyframes glowyx-click-burst-fade{0%{opacity:0}8%,55%{opacity:1}100%{opacity:0}}
```

`x`, `y` and `start` are set on the layer, the rest on each bead. `start` is `min(18, distance / 3.1)` px, so that every bead flies outwards: the nearest reach is 0.37 of `distance`. For bead `i` of `count`, with `k` colours, `c = i % k` and `turn` a random angle for the whole burst:

| | Value |
|---|---|
| Colour | `colors[c]` |
| Reach | `distance * (1 - 0.52 * c / max(1, k - 1)) * random(0.78 to 1)` px |
| Angle | `turn + (i + random(-0.4 to 0.4)) * 360 / count` degrees |
| Size, halo included | `random(11 to 18)` px. The core is 28% of it, 3 to 5 px across |

The gradient ends in the colour at 1%, not in plain `transparent`, which can draw a grey fringe in Firefox. (Border Beam's own gradients do end in `transparent` and show no fringe there.) Beads start 18 px from the point, nearer when `distance` is under 56, so few of them cross the label.

With the defaults the three rings end at up to 56, 41 and 27 px. Most of the distance is covered in the first 90 ms, so it feels like a reply to the click.

#### Behaviour

React state holds the bursts: `{ id, box, x, y, beads }[]`, empty at first, so the server renders none. All random numbers are drawn in the click handler, never in render.

The root listens with **`onClickCapture`**. That sees the click even if the button stops it from bubbling, and it never calls `preventDefault` or `stopPropagation`. In the handler, in order:

1. **Stop** if any of these is true:
   - `enabled` is false, or reduced motion is on;
   - the target is not inside the root in the DOM (a menu rendered elsewhere, but a React child);
   - the target is in something disabled: `target.closest(':disabled,[aria-disabled="true"]')`. A `<Button loading>` stays focusable, so the browser still sends its clicks;
   - the target is the root itself, and the root is only a wrapper: `target === root && !root.matches("a,button,input,label,summary,[role]")`. That is a click beside the button;
   - fewer than 60 ms have passed since the last burst (`event.timeStamp`), or 6 bursts are alive.
2. **Find the point:** `clientX`, `clientY`. If `event.detail` is 0 the click came from a key, a form or script, so use the middle of `event.target`.
3. **Work out the layer's box:** a square reaching `distance + 8` px each way from the point (the 8 px are for the halo: it reaches 7 px past a bead's centre at the end of its flight), cut to the viewport (`documentElement.clientWidth` × `clientHeight`) and to the inner box of every ancestor below `body` whose `overflow-x` isn't `visible`. Beads outside it would be invisible anyway. Without this, a burst near the edge of a page or a panel makes a scrollbar flash up.
4. **Add the burst,** with positions relative to the root's box, and set a timer for 750 ms that removes it by `id`.

- **The 60 ms gap** turns a click on a label, which the browser repeats on its checkbox, into one burst. It also thins out a held Enter key.
- **A timer, not `animationend`:** if the click hides the button (a tab, a dialog), the event never comes, and the burst would play again when the button returns.
- **Unmount and StrictMode:** clear the timers in an effect's cleanup.
- **Prop changes in flight** apply to the next burst.

So 40 fast clicks give 40 `click` events, at most 6 live bursts, and no layer or animation is left after 0.9 s. Page and panel scroll sizes don't change for a burst at the page's corner or at a panel's edge, as long as the click leaves the root's size alone. The layer is placed from the root's box at the click, so a new label that is narrower or wider takes the burst along: with a label 3 px narrower in a right-hand corner, the page is 3 px wider until the burst ends. We accept that; a button of one width avoids it.

#### Without motion or script, off screen, paused, forced colours

- **Reduced motion:** nothing is added to the page at all. The class covers a preference that changes in mid-burst.
- **No script:** the button is plain.
- **Off-screen, hidden tab:** a burst ends by itself.
- **Forced colours:** invisible, so nothing covers the label.

#### Assistive tech and keyboard

- The wrapper has no role, no name and no focus stop. The button inside is as it was.
- Enter and Space burst from the button's middle.
- Nothing is announced. A burst must not be the only sign that something worked: change the label, or use a Toast.
- **2.3.1 (flashes):** at the default a burst never lights anything further than 62 px from the click, a disc of 12,000 px², against the limit of 21,824. With the default `count`, six bursts on one spot change at most 7,100 px² at a moment, and 5,100 px² by a tenth of full luminance or more. At `distance={75}` the disc is 20,600 px², still under the limit.

#### Edge cases

- **Disabled or loading button:** no burst.
- **Label under the light:** a few beads cross the words for about a quarter of a second. Text isn't moved.
- **On our cobalt button** the cobalt beads show only once they have left the button. That is why the first example is an outlined one. For a primary button, `colors` can start with another colour.
- **A root replaced through `render`:** React moves the handler with it, and nothing else holds the element.
- **Rapid clicks:** past six live bursts, new ones are skipped rather than cutting old ones short. The clicks go through.
- **Link:** the page goes on loading as usual. The burst is cut off by the new page.
- **Several clickable things inside:** each click bursts at its own point.
- **An ancestor that clips** (Card with `overflow-hidden`): the burst stops at its edge.
- **An ancestor scaled by a transform:** the point is off by the scale. Not corrected.
- **Right-to-left, 320 px:** no change.

#### Cost

On a quiet page and a CPU slowed four times: nothing while idle, and 35 to 65 ms of main thread a burst, spread over 0.7 s. The click handler took 0.8 to 6 ms, without React's own share. Fading the layer instead of each bead saves a third.

#### Tests

Unit, beside the shared contract (§8.2):

- A click calls the button's handler and adds one layer with 18 beads. After 750 ms of fake time it is gone. Use fake timers and set the event's `timeStamp` from the same clock, above 0 because React swaps 0 for `Date.now()`: with real ones a slow machine ends a burst outside `act()`, and the test fails now and then. A button that calls `stopPropagation` still bursts, and `defaultPrevented` stays as the button left it.
- Eleven clicks, 65 ms apart: every handler call happens, and there are six layers. Two clicks within 60 ms give one.
- `detail: 0` puts the point at the middle of the button (stubbed box).
- Reduced motion and `enabled={false}`: handler called, no layer.
- A `<Button loading>`, a disabled one and a click on the wrapper itself add no layer.
- `distance={200}` counts as 75, and -1 as 0. `count={2.6}` gives 3 beads, 100 gives 60, -1 none. `NaN` gives the default for both.
- With `distance={20}` every reach is larger than the start.
- Unmounting in mid-burst leaves no timer. `renderToString` has no layer. axe passes with a burst on screen.

Browser, one check: click a button of one width in the bottom-right corner of a page. The page's `scrollWidth` and `scrollHeight` stay the same during the burst, and no `[data-click-burst-layer]` is left a second later.

#### Examples and docs

- `click-burst-like`, **"Like"** (first on the page): an outlined heart `Toggle` with `aria-label="Like"`, `pressed={liked}` and `onPressedChange={setLiked}`, in `<ClickBurst enabled={!liked}>`. It is the case where the light shows best.
- `click-burst-save-button`, **"Save button"**: `<ClickBurst><Button variant="outline">Save changes</Button></ClickBurst>`.
- **Description:** "A small burst of light from the point you click."
- **Usage:** the code of the second example.
- **Accessibility:** "The burst is hidden from assistive tech and never gets in the way of the click. Enter and Space set it off too. Don't let it be the only sign that something worked: change the label or show a message."
- **Motion:** "Each burst lasts 0.7 seconds, moves with transform and opacity, and removes itself. When the visitor has asked their system for reduced motion, there is no burst."

#### Not chosen

- **Equal lines shooting out in a circle:** a look known from other libraries, and it reads as a drawing, not as light.
- **Flat petals and square-ended streaks:** confetti. A soft-edged bead was better, but on white it still read as sprinkles; the halo makes it light.
- **Changing each bead's colour as it cools:** a repaint every frame.
- **Canvas:** a second drawing surface, a frame loop and colours to resolve, for 18 dots.
- **A burst from behind the button:** most of it is hidden by any wide button.
- **`animationend` for clean-up; a layer of fixed size:** see Behaviour.
- **`position: fixed` beads,** to avoid scrollbars: wrong inside any transformed parent, Tilt Card and Magnetic included.

## 7. Docs

- **One page per effect,** in the existing template and under the categories that exist: `text-effects` for the seven text effects, `background-effects` for the four backgrounds, `interactive-effects` for the other eight, Animated List included.
- **Example titles come from the example keys** (`split-text-on-scroll` gives "On scroll"), so no list of titles has to be edited. The keys in §6 were chosen for that.
- **Every example with a continuous effect has its own pause button,** built as in §4.14, whether its line in §6 mentions one or not. Otherwise the docs page itself would fail 2.2.2, and people would copy code without one. One button stops every loop of its example. The home page and the examples of Aurora and Gradient Text have theirs since 0.1.0. Shimmer Text's "Working on it" ends with the work instead: its button is the one that finishes it.
- **Props tables** use the doc comments of §6. `renderNote` learns the element `"ul"`, and DockItem, whose element depends on `href`, has a sentence of its own. Each entry has a `usage` snippet, which works without Tailwind, and `clientUsage: true` if the snippet calls a hook or hands a component a function.
- **Accessibility and motion texts** are the sentences given in §6. Some have code between backticks, which 0.1.0's pages show as such only in notes: the page treats these two texts like the notes from now on. Those of the backgrounds share their first sentence and their last, and all five background pages share Aurora's note "The parent it fills" but for the name in it. Write the shared parts once, in `content/notes.ts`.
- **The six effects that play once,** Split Text, Blur Text, Animated List, Typewriter, Count Up and Scramble Text, have a note "Playing it again": "It plays once. Give it a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `duration` or `delay`, keep the whole under five seconds: what moves for longer needs a way to stop it." Typewriter's begins "One text plays once. Give the component a new `key`", and speaks of raising `delay` or lowering `speed`.
- **A docs page has one `<h1>`,** its own title, so no example holds one. In the reveals, a headline in the first example is an `<h2>` and in a later one, which stands under an `<h3>`, an `<h4>`. The text effects use a `<p>` in heading type. The usage snippets show the `<h1>` that people would write.
- **Every page of an effect with `colors` or `color`** says: "The default colours keep their contrast in light and dark mode. Check your own."

**Getting started,** section "Reduced motion": keep it, and add a section "Pausing motion" after it:

> "Effects that keep moving take `paused`. Give people one button that sets it on all of them: WCAG 2.2.2 asks for a way to stop anything that moves for more than five seconds. Stopping on hover, or for reduced motion alone, is not enough."

with the code of §4.14 under it, in lines of at most 39 characters, which is what a phone shows without scrolling. The section gets its line in the page's list of contents.

Three sentences on that page were written for two effects that never stop, and change in the wrap-up:
- "Reduced motion" says that every effect shows a still frame. Now text and lists are simply there, backgrounds hold still, and cards and buttons light up without moving.
- "Style a part of a component" names the attributes of two effects. Now it says that each effect has one with its own name, and that the two cards have a `data-slot` too.
- "Change the theme" gains `--glow-dark`.

**Pictures.** The README's and the wiki's pictures of the components stay as they are. The effects get one of their own, in light and dark mode, taken by `scripts/media/shoot.ts` under reduced motion. A recording would move with no way to stop it.

**READMEs and wiki.** The names, links and counts in both READMEs, `wiki/Home.md` and `wiki/Component-Catalogue.md` change once, in the scaffold commit (§9.1), because `front-pages.test.ts` compares them with the docs entries. `wiki/Roadmap.md` lists the nineteen under 0.2.0 already.

## 8. Testing

### 8.1 What each kind of test can show

jsdom has no layout, no canvas, no media queries for motion in CSS, and no animations. Unit tests therefore check structure, state, attributes and arithmetic. Whether something is seen, still, readable or in the right place is checked in real browsers.

### 8.2 The shared contract, as unit tests

`packages/ui/test/effect-contract.tsx` exports one function. Every effect's test file calls it once, then adds the tests of its section in §6.

```ts
export interface EffectContract {
  /** The slug, such as "border-beam". */
  slug: string;
  /** Renders the effect with the given props on its root. */
  render: (props: Record<string, unknown>) => ReactElement;
  /**
   * It keeps moving by itself: adds the checks of `data-paused`. `"after-first"` is for Typewriter
   * with several texts, whose first one a reveal plays. Default `false`.
   */
  continuous?: boolean | "after-first" | undefined;
  /** It is decoration: adds the checks of `aria-hidden` and of children. Default `false`. */
  decorative?: boolean | undefined;
}

export function testEffectContract(contract: EffectContract): void;
```

| Always | |
|---|---|
| Root | has `data-glowyx-<slug>`; a caller's `className` comes last, `style`, `id` and handlers arrive, `ref` is the root |
| The mark | `glowyx` is the first class of the root and of every element inside that has a class; a root with a `data-slot` goes without |
| `render` | another tag keeps the attributes, and hooks follow the new element |
| CSS | holds none of `& < > " '`; every selector starts with `[data-glowyx-<slug>]` or `[data-<slug>-`; every keyframe is named `glowyx-<slug>-…` |
| Server | `renderToString` works and gives the same markup twice |
| Hydration | in StrictMode, no console error and no warning |
| Unmount | no observer, listener on `window` or `document`, frame or timer is left |
| axe | no violations |

| If continuous | |
|---|---|
| Server | `data-paused=""`; with `paused`, `"asked"`. With `"after-first"`, none and `"asked"` |
| In view | `data-paused` goes; off screen or in a hidden tab it is `""`. Not with `"after-first"`: Typewriter's own tests check it from the second text on |
| `paused` | `"asked"`, on screen or off |
| `speed`, for every effect but Gradient Text, Shimmer Text and Rotating Text, which count in seconds | 0, -1 and `NaN` give `"asked"`; `Infinity` gives the same as 1 |

| If decorative | |
|---|---|
| Root | `aria-hidden="true"`, also when the caller passes `aria-hidden="false"` or `children` |

**What it leaves to each effect's own tests:** that a caller can't replace the root's attributes (§4.2); the listeners that Particles puts on its parent; and what becomes of a caller's `role` on an Animated List that is no `ul` or `ol` (§6.3).

**Files of their own:** `glow`, `effect-numbers`, `text-pieces`, `dock-lens` and `particle-field` as plain functions; each hook with a small test component. `text-pieces` has the table of §4.7 as its cases, and checks that 1,000 seeded random strings equal their pieces joined up. Cases of the hooks that are easy to miss:

| Hook | Case |
|---|---|
| `useAttach` | A replaced element: the old one is let go, the new one attached, once each in StrictMode |
| `useSpeed` | From 2 to 0 the `rate` stays 2, and `stopped` is `true` |
| `useFrame` | A callback that unmounts its component is not called again |
| `useReveal` | `replay` turned off while `armed`: it still plays when it is seen |
| `usePointerFollow` | A `pointermove` on the element with no `pointerenter` before it starts the light. The element scrolled away under a still pointer: `presence` returns to 0. Something inside focused before the hook attached: the light is on it |

**React 18.** The existing job runs these tests with React 18.3 as well.

`scripts/a11y/focus-rings.test.ts` reads `focus…:ring-…` classes only. Dock's ring is a shadow and Marquee's an outline, so their own unit tests assert that both use `--ring` at full strength.

### 8.3 Real-browser checks

A Playwright project for each engine runs `packages/ui/e2e/effects/`. Each effect has a spec and a fixture of its own there. The helpers in `packages/ui/e2e/effects/page.ts`:

```ts
/** Builds `fixture/effects/<slug>.tsx`, whose exported components are its scenes, once per spec file. */
export function effectPage(slug: string): {
  open(page: Page, scene: string, options?: {
    /** When React takes over the server's HTML. Default `"now"`. */
    hydrate?: "now" | "never" | number;
    /** `"none"`: no base styles. `"reset"`: an ordinary unlayered reset. Default `"none"`. */
    host?: "none" | "reset";
    dark?: boolean;
    dir?: "ltr" | "rtl";
  }): Promise<Locator>;
};

/** Sets `paused`, waits, and expects no running animation under the root; then resizes it and looks again. */
export function expectPausedStill(page: Page, root: Locator, setPaused: () => Promise<void>, settle?: number): Promise<void>;

/** The worst contrast of each text over the pixels next to its letters, its own words hidden, at the given moments, in seconds of each animation's own clock. */
export function contrastNextToText(page: Page, texts: Locator, moments: readonly number[]): Promise<number[]>;

/** The worst contrast of a text colour against any pixel of an element, at the given moments, in seconds. */
export function worstContrast(page: Page, element: Locator, colour: string, moments: readonly number[]): Promise<number>;
```

- A scene is rendered to HTML in Node and hydrated in the page from the built package, with the prebuilt stylesheet and no Tailwind.
- `expectPausedStill` waits `settle` ms, 100 by default and 1200 for Rotating Text. "Still" means that `root.getAnimations({ subtree: true })` holds nothing with `playState === "running"`. Particles has no animation, so neither this helper nor the other checks for continuous effects can be used for it: compare its canvas twice, 300 ms apart, paused and scrolled away.
- `contrastNextToText` freezes every animation at each moment, hides the words, takes a picture, and compares the computed text colour with every pixel in the words' line boxes grown by 2 px.
- Hiding the words makes their `color` transparent. A gradient made of `currentColor` is then empty too, so a scene that measures one gives it a colour of its own.

**Checks every effect gets,** in all three engines:
1. Without script: finished, or playing to its finish, and nothing hidden after two seconds. Under reduced motion: nothing runs.
2. Both hosts give the same computed styles on the effect's pieces. `box-sizing` is compared only on pieces with padding or a border: on the others a reset changes the value and nothing you can see.
3. At 320 px the page doesn't scroll sideways.
4. The three engines log no error, and hydration no warning.
5. Continuous effects: `expectPausedStill`, and nothing runs while it is scrolled away.
6. Under `print` media, reveals and text effects show their finished text, and no text has a transparent `color` or `-webkit-text-fill-color`. No element of an effect has `print-color-adjust: exact`.

Then the checks of its own in §6.

**`reveal.spec.ts`** checks `useReveal` once, with a Split Text, for all six effects that use it:

| Promise | Check |
|---|---|
| No flash on screen | The first letter's animation clock, read every frame through a hydration 300 ms after load, never goes back |
| Held off screen | Every reveal below the fold is `armed` after hydration |
| Plays when seen | Scrolled in and read .26 s later: `playing`, part-way |
| Never replays unasked | Scrolled away and back, then `display: none` and back: no new state, nothing hidden |
| Replays when asked | `replay`, scrolled in and out twice: armed, playing, armed, playing, armed |
| Focus finishes it | A real Tab to a link or button below the fold: whole text within 100 ms. A mouse click while it plays: still `playing`. In WebKit test the button, because Safari's Tab skips links |
| No `IntersectionObserver` | Deleted before load: everything shown |
| Print | Print media while armed: nothing hidden |
| Inside a scrolling panel | Below the panel's own fold: armed, then plays when the panel scrolls |
| Largest Contentful Paint | In Chromium, a headline's entry has the time of first paint |

**Docs.** 0.1.0's smoke tests check that the home page's button stops every animation in the hero, and that every example of Aurora and Gradient Text has a button that stops it. The second covers each new page with a continuous effect as well.

### 8.4 Frame cost

Times on a shared machine say little: single figures moved by a third from run to run. Counts don't move, so `cost.spec.ts` asserts counts, in Chromium, over two seconds on a page where nothing else runs, read from `Performance.getMetrics`:

| Effect | Layouts a second | Style recalculations a second |
|---|---|---|
| Aurora, Grid Pattern, Waves, Beams, Border Beam, Marquee | 0 | 0 |
| Particles | 0 | 35 at most |
| Shimmer Text, Gradient Text | 0 | 65 at most |
| Rotating Text | 2 at most | 25 at most |
| Typewriter, several texts | 6 at most | 65 at most |
| Every pointer effect, Click Burst and finished reveal, at rest | 0 | 0 |
| Every continuous effect with `paused` | 0 | 0 |
| Every pointer effect, while the mouse moves over it | 0 | not checked |

Allow one stray layout and two recalculations in a whole run. The reveals have no limit while they play, because they end.

**In Firefox,** Grid Pattern must reach 30 frames a second over two seconds. An earlier form of it ran at 4, and nothing but a look at Firefox showed it.

**By hand, before the milestone ends:** main-thread time for each effect beside Aurora on the slowed CPU, on a machine that is doing nothing else. The figures in §6 are the ones to compare with. A continuous effect that costs more than Aurora must have its reason in its section; Particles, the pointer effects and the text cycles do.

### 8.5 Size

`scripts/package/check-size.ts` has one budget for the four charts together. It gets a table of the effects beside it, each with its file and its budget. For each it builds a page that imports that effect alone from the built package, and measures it minified and gzipped, with the shared files it needs and without React, Base UI, `cn` and `lucide-react`. No effect's build may hold another effect's file, as with the charts today.

| Effect | Measured, gzipped | Budget |
|---|---|---|
| Split Text | 2,371 B | 2,800 B |
| Blur Text | 2,318 B | 2,700 B |
| Animated List | 2,470 B | 2,900 B |
| Typewriter | 3,793 B | 4,400 B |
| Count Up | 3,063 B | 3,600 B |
| Scramble Text | 2,916 B | 3,400 B |
| Shimmer Text | 1,379 B | 1,600 B |
| Rotating Text | 2,128 B | 2,500 B |
| Particles | 4,446 B | 5,200 B |
| Grid Pattern | 1,983 B | 2,300 B |
| Waves | 1,951 B | 2,300 B |
| Beams | 1,665 B | 2,000 B |
| Magnetic | 2,568 B | 3,000 B |
| Tilt Card | 2,880 B | 3,400 B |
| Spotlight Card | 2,674 B | 3,100 B |
| Dock | 4,732 B | 5,500 B |
| Border Beam | 2,787 B | 3,300 B |
| Marquee | 3,580 B | 4,200 B |
| Click Burst | 1,837 B | 2,200 B |

The budget is about 15% above what was measured, rounded up to 100 B. Tilt Card and Spotlight Card were measured without Card's classes, which add about 110 B and fit in their budgets. All nineteen together measured 26,512 B, because they share files. Aurora measured 1,261 B and Gradient Text 1,050 B before §5. With the shared files they gain, their budgets are 1,800 and 1,600 B. The budget for all twenty-one together is 30,500 B. These two add only their own code to it, because the shared files are counted already.

Importing Button must still bring no effect code. The existing check for the charts covers that with one more folder, `components/effects/`.

## 9. Groundwork and build order

### 9.1 What stops people editing the same lines

More than ten files list every component, and nineteen branches would each add a line to all of them. The smallest change is to **write those lines once, before the branches start**: one commit adds every name, with a stub behind each. After it, a branch replaces its stubs and touches only files of its own.

| File | In the scaffold commit | Afterwards |
|---|---|---|
| `packages/ui/src/index.ts` | All export blocks, in their alphabetical places | not touched |
| `packages/ui/package.json` | An entry in `exports` for each of the 19, in its alphabetical place: `"./split-text": { "types": "./dist/components/effects/split-text.d.ts", "default": "./dist/components/effects/split-text.js" }` | not touched |
| `registry.json` | Items for the 19 effects, `particle-field` and `dock-lens`, before the charts. The items of the shared files come with those files | not touched |
| `scripts/package/check-dist.ts` | All names in `api` | not touched |
| `scripts/package/size-budgets.ts` | The nineteen budgets of §8.5. The file, `check-size.ts` and `check-size.test.ts`, whose fake package is made from it, come in step 6 | not touched |
| `scripts/registry/check.ts` | Nothing: it changes in step 2, before Aurora does in step 6. The block for Aurora goes, and one loop takes its place. For every item but the blocks: its file is installed, no `@/registry/` import is left, every `@/` import points at an installed file, and the first line is right: no `"use client"` in `lib/` or in a file on the `serverSafe` list, and `"use client"` in every other file. The list moves from `check-dist.ts` to `scripts/package/server-safe.ts`, beside the check that uses it, so that both scripts read one | not touched |
| `scripts/registry/fixture/src/main.tsx` | Imports of the 19 new files in `src/ui`. Each new hook's import comes with its item, in steps 3 and 4 of §9.3 | not touched |
| `packages/ui/e2e/fixture/scope.tsx` | One of each new component, written as `<ui.Name …>`, with the props and children it needs: `DockItem` inside `Dock`, the backgrounds each in a section with the three declarations of §4.10, Typewriter and Rotating Text with several texts and `loop={false}`, so that every inner piece is drawn | not touched |
| `apps/docs/src/content/components.ts` | Spreads `effectDocs` from `content/effects/index.ts`, which imports one file per effect. Aurora's and Gradient Text's entries move there as well. The helpers the entries share (`renderNote`, `partsNote`, `pausesNote`, the note on a background's parent) move to `content/notes.ts` | not touched |
| `apps/docs/src/content/components.test.ts` | "Interactive effects" in the list of sidebar groups, between "Background effects" and "Charts and dashboard"; `renderNote` and `partsNote` imported from `./notes`; the test of Aurora's parent covers all five backgrounds | not touched |
| `apps/docs/src/examples/index.ts` | All 38 imports and map lines | not touched |
| `exampleTitles` in the component page | nothing: titles derive from the keys | not touched |
| `playwright.config.ts`, `ci.yml` | Projects `effects-chromium`, `effects-firefox` and `effects-webkit` on `packages/ui/e2e/effects`, which the `package` project ignores. CI installs all three engines, and `CONTRIBUTING.md` and `wiki/Architecture.md` name them. All in step 5 | not touched |
| `packages/ui/e2e/prebuilt-styles.spec.ts` and its fixture | nothing: effects have their own | not touched |
| `README.md`, `packages/ui/README.md`, `wiki/Home.md`, `wiki/Component-Catalogue.md` | The 19 names, with their links where the page has links, and the counts: 65 components, of which 40 core components, 4 charts and 21 effects. What still calls them planned goes: the catalogue's "Planned for 0.2.0", the line on 0.2.0 under "What comes next" in `README.md`, and "the effects that are planned" in `wiki/Home.md`. With them go the tests in `front-pages.test.ts` that want planned effects: the one on the catalogue, the last line of the one on the roadmap, and the fact about "more effects" | not touched |

**The stubs**
- **Component:** the final props interface from §6, every optional property with `| undefined`, and a component that returns `null`, with the comment `// stub: milestone 6`.
- **Docs entry:** the final one. Its description, props rows, notes and sentences are in §6 already, and the types check the rows against the props.
- **Example:** a component that returns `null`, with the same comment.
- **`lib/particle-field.ts`, `lib/dock-lens.ts`:** the final signatures.

So the whole build, both checks and the docs are green from the scaffold on, and stay green after each merge. With the real component in place of its stub, `scope.spec.ts` also checks that branch's marks (§4.2). It can't see the beads of a Click Burst, which exist only after a click, so that effect's own tests look at their mark. The milestone may not merge into `main` while `git grep "stub: milestone 6" -- packages apps` finds anything; the documents name the words too.

The registry check also lints every copied file with the recommended rules of `eslint-plugin-react-hooks`, and a warning fails it. So the hooks of steps 3 and 4 have to pass it before the effects start.

**What one effect's branch may touch:**

```
packages/ui/src/components/effects/<slug>.tsx, <slug>.test.tsx
packages/ui/src/lib/particle-field.ts, dock-lens.ts   (Particles, Dock; each with its test)
packages/ui/e2e/effects/<slug>.spec.ts
packages/ui/e2e/fixture/effects/<slug>.tsx
apps/docs/src/content/effects/<slug>.ts
apps/docs/src/examples/<slug>-*.tsx
```

It adds no changeset: the milestone has one, written in the wrap-up. A list of exceptions in a test, such as the one in `logical-sides.test.ts`, is a shared file too, and no effect needs a line in one.

A branch that finds a fault in a shared file fixes it in a commit of its own on the milestone branch, with a test, and the others rebase. It does not carry a private copy.

**Not chosen:** a script that builds the lists from the folders. It would need a generated `index.ts`, a new form for `registry.json` and an order for the sidebar, all to save one commit. It is worth having if a later milestone adds many more components.

### 9.2 The test harness

jsdom can't test the reveals as the repository stands:

- **It has no `AnimationEvent`.** React looks for it when `react-dom` is first imported, and without it listens for `webkitAnimationEnd`. No test can then reach an `onAnimationEnd`.
- **`test/setup.ts` makes `getAnimations()` answer `[]`,** which `useReveal` rightly reads as "it has ended". Every reveal is `done` at mount.
- **The mocked `ResizeObserver` does nothing,** `Element.prototype.animate` is missing, and there is no 2D context.

`packages/ui/test/animation-event.ts`, first in `setupFiles`. It is a file of its own because `setup.ts` imports Testing Library, and with it React:

```ts
/**
 * jsdom has no AnimationEvent, and React looks for it when react-dom is first imported: without it
 * React listens for `webkitAnimationEnd` instead, and no test can reach an `onAnimationEnd`.
 * So this file has to come before every other setup file, and must import nothing.
 */
if (!("AnimationEvent" in window)) {
  class AnimationEvent extends Event {
    readonly animationName: string;
    readonly elapsedTime: number;
    readonly pseudoElement: string;
    constructor(type: string, init: AnimationEventInit = {}) {
      super(type, init);
      this.animationName = init.animationName ?? "";
      this.elapsedTime = init.elapsedTime ?? 0;
      this.pseudoElement = init.pseudoElement ?? "";
    }
  }
  Object.defineProperty(window, "AnimationEvent", { value: AnimationEvent, configurable: true });
}

export {};
```

Added to `packages/ui/test/observers.ts`:

```ts
// To add to packages/ui/test/observers.ts. `installObserverMocks` calls the two installers and
// `resetObserverMocks` the two resets; the getAnimations line in setup.ts goes away.

let animations: ReadonlyArray<Partial<CSSAnimation>> = [];

/**
 * What `getAnimations()` answers, on every element, until the test ends. Call it before rendering:
 * an effect that enters asks at mount whether its animation is still running. The default, none,
 * means "it has ended", which is also what Base UI's popups need in order to close.
 */
export function setAnimations(list: ReadonlyArray<Partial<CSSAnimation>>): void {
  animations = list;
}

export function installAnimationMocks(): void {
  Element.prototype.getAnimations = () => animations as Animation[];
}

export function resetAnimationMocks(): void {
  animations = [];
}

/** Records what is observed, so a test can say that an element changed size. */
export class MockResizeObserver implements ResizeObserver {
  static readonly instances = new Set<MockResizeObserver>();
  readonly elements = new Set<Element>();
  constructor(readonly callback: ResizeObserverCallback) {
    MockResizeObserver.instances.add(this);
  }
  observe(target: Element): void {
    this.elements.add(target);
  }
  unobserve(target: Element): void {
    this.elements.delete(target);
  }
  disconnect(): void {
    this.elements.clear();
    MockResizeObserver.instances.delete(this);
  }
}

/** Tell every mocked ResizeObserver watching `el` that its size changed. Stub the size itself first. */
export function triggerResize(el: Element, width = 0, height = 0): void {
  for (const observer of [...MockResizeObserver.instances]) {
    if (!observer.elements.has(el)) continue;
    const contentRect = new DOMRect(0, 0, width, height);
    const box = [{ inlineSize: width, blockSize: height }];
    observer.callback(
      [{ target: el, contentRect, borderBoxSize: box, contentBoxSize: box, devicePixelContentBoxSize: box }],
      observer,
    );
  }
}
```

Added to the same file, as stubs a test asks for:

```ts
export interface MockAnimation extends Partial<Animation> {
  target: Element;
  keyframes: Keyframe[] | PropertyIndexedKeyframes | null;
  options: number | KeyframeAnimationOptions | undefined;
  play: Mock;
  pause: Mock;
  cancel: Mock;
}

/** Gives every element an `animate` that records its calls, until the test ends. Without it, `animate` stays missing. */
export function recordAnimate(): MockAnimation[];

/** Gives every canvas a 2D context that counts its calls by name, until the test ends. Without it, `getContext` answers `null`. */
export function countCanvasCalls(): Map<string, number>;
```

- Call `setAnimations([{ animationName: "any" }])` before rendering, or a reveal is done at mount.
- For Count Up in mid-count: `{ animationName: "glowyx-count-up-reel", currentTime: 830 }`.
- For the pointer effects: stub `getBoundingClientRect` and the `offset…` properties, and drive `requestAnimationFrame` by hand. jsdom has `PointerEvent`, but no `elementFromPoint`.
- The objects that `recordAnimate` gives have no `effect`: an effect that needs a duration again keeps it in a variable.
- jsdom calls `setImmediate` whenever a `<style>` is added, as React 18 does with every effect. A test that counts timers leaves it out of the ones it fakes.
- Without `countCanvasCalls`, jsdom prints "not implemented" when a canvas is asked for its context: call it before every test of Particles.
- jsdom's `:focus-visible` is no guide: it matches a button that script has focused, with no key pressed before. Stub `matches` in every test that depends on it.

### 9.3 Order

| Step | What | Done when |
|---|---|---|
| 1 | Test harness (§9.2) | The existing tests pass, and a test reaches an `onAnimationEnd` |
| 2 | `glow`, `effect-numbers`, `text-pieces`, `card-classes`, with tests and registry items; `--glow-dark` in `tokens.css`, in `cssVarsFor` with a test, and beside the other tokens in the visual-direction document; the registry check's one rule for every installed file (§9.1) | Card looks as before |
| 3 | `use-attach`, `use-running`, `use-frame`; `use-format-locale`, with the charts moved over to it. Each with its registry item and its import in `fixture/src/main.tsx`, where `ChartLocale` now takes `useFormatLocale`, and a `ChartSwatch` keeps the import from `@/ui/chart-parts` | The charts' tests pass; the one for the locale moves with the hook. `npm run registry:check` passes, its lint included |
| 4 | `use-reveal`, `use-pointer-follow`, in the same way | Their unit tests, and the registry check |
| 5 | The effect contract (§8.2), the browser helpers and projects (§8.3), the CI change | |
| 6 | Aurora and Gradient Text (§5), the docs around them, and the size check (§8.5). The tests in `e2e/effects.spec.ts`, with their scenes in `e2e/fixture/effects.tsx`, move to `e2e/effects/`: `aurora.spec.ts`, `gradient-text.spec.ts` and `use-in-view.spec.ts` | Contract, pause check and contrast pass on both. They are the first users of steps 2 to 5 |
| 7 | The scaffold (§9.1), and `cost.spec.ts` with a row for each effect that skips stubs | Everything is green with 19 stubs |
| 8 | **The nineteen, in parallel** | Each: its section of §6, its tests in all three engines, its budget |
| 9 | Wrap-up | see below |

Steps 1 to 7 are done in order, each in a commit or a few. `reveal.spec.ts` comes with Split Text, the first reveal.

**Step 8 needs no order.** These groups share the most thinking, and the first in each is the simplest:

| Group | Order |
|---|---|
| Backgrounds | Beams, Waves, Grid Pattern, Particles |
| Reveals | Split Text, Blur Text, Animated List |
| Text over time | Shimmer Text, Rotating Text, Scramble Text, Count Up, Typewriter |
| Pointer | Magnetic, Tilt Card, Spotlight Card, Dock |
| Loops and bursts | Click Burst, Border Beam, Marquee |

Each effect merges into the milestone branch by itself. One pull request takes the milestone to `main`. Merging it puts the docs, the copy registry and the wiki live at once, while npm still has 0.1.x: so it merges on the day of the release.

**Wrap-up**
1. No stub is left.
2. The READMEs, the wiki and the roadmap read once more, as a visitor would. The roadmap says that 0.2.0 is out only when it is.
3. One changeset, `.changeset/effects.md`, with `"glowyx-ui": minor`: the nineteen effects by group, one line each, then what Aurora and Gradient Text gain, and that a whole heading in Gradient Text is .3em taller (§5.2). Nothing needs a line that starts "Breaking:".
4. All pages looked at together, light and dark, at 320 and 1440 px: do the twenty-one look like one family?
5. The smoke test of the examples' pause buttons on every page with a continuous effect, and the effects' picture for the README and the wiki (§7).
6. Costs measured by hand (§8.4), and the open points of §10 that a person has to check.

## 10. Open points

**Left to the builder:** names of helper functions, how the arithmetic is split up, and the wording of comments. Where a value is in this document, it stays, unless a check in §8 fails with it.

**A person has to check, before 0.2.0 is published:**

| What | Where to look |
|---|---|
| A real iPhone and a real Mac with Safari | The cost of Blur Text's blur and of Aurora's; Tilt Card's lit rim, where WebKit showed a step of half a pixel; Marquee's scrollbar and the change from moving to scrolled |
| NVDA with Firefox and Chrome, VoiceOver with Safari | The hidden copy of a text; Marquee's row; Dock's labels; Animated List |
| Voice control | Pressing "Pause motion" and a Dock item by its visible name |
| A graphics card | Particles' light in light mode shows very faint rings when drawn in software. Beams runs at 35 to 52 frames a second in software-drawn Firefox |
| Our floor: Chrome 111, Safari 16.4, Firefox 128 | The docs page of every effect. Above all container query units in the backgrounds, `calc()` as a percentage in `color-mix()` (§4.8), and `oklch()` as a canvas `fillStyle` |
| A pen | The pointer effects |
| macOS with scrollbars always shown, in Firefox | A paused Marquee |

**Known and accepted:**
- `quiet` protects a centred block of text only (§4.10).
- A focusable scrolling panel finishes its reveals when it is tabbed to (§4.6).
- Under a link, the line shows below letters that have yet to come (§4.7).
- A reveal watched before hydration can play once more (§4.6).
- The light under a mouse that hasn't moved since the page loaded goes out at hydration, until it moves (§4.9).
- In Chromium, find in page highlights nothing visible for text in two copies (§4.7).
- Kerning between Split Text's letters is lost in WebKit (§6.1).

**Not known:** what a reveal shows in a tab opened in the background. We expect it to wait for the tab's first frame; it couldn't be checked headless.

**Settled in 0.1.0:** Aurora against the rule for broad light (§4.10). Its layers have an opacity of .35 in both modes, which keeps `muted-foreground` at 4.5:1 or more, and a browser test holds it.

