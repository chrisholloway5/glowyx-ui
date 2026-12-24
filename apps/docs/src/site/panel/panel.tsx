"use client";

import { cn } from "cn";
import { Button } from "glowyx-ui";
import {
  Component,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { LoadFailed } from "../load-failed";
import { MadeUpLinks } from "../made-up-links";
import { useMotionPaused } from "../motion";
import { MotionNote } from "../motion-note";
import { SiteLink } from "../site-link";
import { WithBreaks } from "../with-breaks";
import { PanelCode } from "./code";
import {
  type Control,
  controlId,
  type Given,
  givenBy,
  keyOf,
  same,
  type Values,
  writtenBy,
} from "./control.ts";
import { GivenContext } from "./controlled.tsx";
import { ControlFor } from "./controls";
import { print, type Template } from "./print.ts";

/** How the scene stands on the stage. */
export type Stage = "center" | "wide" | "fill";

/** What moves on the stage: the part whose `paused` stops it, and the one whose `loop` ends it. */
export interface Moves {
  part?: string;
  how: "always" | "once";
  loop?: string;
}

export interface PanelProps {
  title: string;
  stage: Stage;
  controls: readonly Control[];
  template: Template;
  moves?: Moves;
  /** The scene. */
  children: ReactNode;
}

/** The stage's first button, which gets the focus when motion plays again. */
const FIRST_BUTTON = "playground-motion";
/** Long enough that a slider's last step is the one that is seen. */
const REPLAY_AFTER = 300;

/** Nothing opens folded code then, and no control does anything. */
const WITHOUT_SCRIPT =
  "[data-panel] [data-needs-script]{display:none!important}[data-folded] pre{max-height:none!important}[data-code-head]{display:inline!important}[data-panel-code]::after{display:none}";

const stages: Readonly<Record<Stage, string>> = {
  center:
    "panel-light flex min-h-40 flex-1 flex-col items-center justify-center-safe p-6 @md:min-h-64 @3xl:min-h-80 @3xl:px-5",
  wide: "flex min-h-40 w-full flex-1 flex-col items-center justify-center-safe p-4 @md:min-h-64 @md:p-8 @3xl:min-h-80 @3xl:px-5",
  fill: "grid min-h-56 flex-1 *:min-h-full @md:min-h-80",
};

/** A piece that throws leaves the code and the controls standing. The next change tries it again. */
class Safe extends Component<{ given: Given; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  override componentDidUpdate({ given }: { given: Given }) {
    if (this.state.failed && given !== this.props.given) this.setState({ failed: false });
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="self-center justify-self-center p-6">
        <LoadFailed what="example" retry={() => this.setState({ failed: false })} />
      </div>
    );
  }
}

const PRESSED = '[aria-pressed="true"]';
/** What takes the focus in a control. In a group of chips the pressed one goes before the first. */
const FIELD =
  '[role="switch"], [role="combobox"], [type="range"], [aria-pressed], input:not([type="color"], [aria-hidden="true"])';
/** Frames to wait for a control whose file is still on its way. */
const PATIENCE = 120;

/** Brings a control into view, takes the focus to it, and lights it up for a moment. */
function show(row: Element, field: HTMLElement) {
  row.scrollIntoView({ block: "center" });
  field.focus({ preventScroll: true });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const light = "color-mix(in oklab, var(--glow-3) 55%, transparent)";
  row.animate?.(
    {
      backgroundColor: [light, "transparent"],
      boxShadow: [`0 0 0 6px ${light}`, "0 0 0 6px transparent"],
    },
    { duration: 1400, easing: "ease-out" },
  );
}

const isEndless = (animation: Animation) =>
  animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY;

/** Whether it moves what people see. The ring round a Send button always turns, but is clear until it is needed. */
function isInSight({ effect }: Animation) {
  const moved = (effect as KeyframeEffect | null)?.target;
  return moved?.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false;
}

/** Whether an animation of the stylesheet runs on the stage without end and in sight, such as a spinner's. */
function useEndless(stage: { readonly current: HTMLElement | null }, asks: boolean) {
  const [endless, setEndless] = useState(false);
  useEffect(() => {
    const element = stage.current;
    if (!element || !asks || !element.getAnimations) return;
    const listening = new AbortController();
    const { signal } = listening;
    const look = () => {
      const found = element.getAnimations({ subtree: true }).filter(isEndless);
      // What is taken off the page, such as the spinner of a picture that has come, tells only its animation.
      for (const animation of found) animation.addEventListener("cancel", look, { signal });
      setEndless(found.some(isInSight));
    };
    look();
    // A transition may have brought something into sight, or taken it out.
    for (const name of ["animationstart", "animationend", "animationcancel", "transitionend"])
      element.addEventListener(name, look, { signal });
    return () => listening.abort();
  }, [stage, asks]);
  return endless;
}

/** Whether the stage is low enough to stay in sight over the controls. */
function useLow(stage: { readonly current: HTMLElement | null }) {
  const [low, setLow] = useState(false);
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => setLow(element.offsetHeight <= window.innerHeight * 0.45);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      removeEventListener("resize", measure);
    };
  }, [stage]);
  return low;
}

/** A piece's live panel: the piece, its props to change, and the code for it. */
export function Panel({ title, stage, controls, template, moves, children }: PanelProps) {
  const [values, setValues] = useState<Values>({});
  const [last, setLast] = useState<{ key: string; count: number }>();
  const [run, setRun] = useState(0);
  // A field may hold what isn't a value yet. Reset draws it anew.
  const [resets, setResets] = useState(0);
  // What the stage's own button says. Until it is pressed, the setting for the whole site counts.
  const [stopped, setStopped] = useState<boolean>();
  const [all, setAll] = useState(false);
  const [told, setTold] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const replay = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(replay.current), []);

  const sitePaused = useMotionPaused();
  const paused = stopped ?? sitePaused;
  const endless = useEndless(box, moves === undefined);
  const low = useLow(box);

  const given = useMemo(() => {
    const own = givenBy(controls, values);
    if (!moves?.part || stopped !== true) return own;
    // Pausing with the button is what the prop is for, so the code says it.
    return { ...own, [moves.part]: { ...own[moves.part], paused: true } } satisfies Given;
  }, [controls, values, moves, stopped]);
  const onStage = useMemo<Given>(
    () =>
      moves?.part && paused && stopped !== true
        ? { ...given, [moves.part]: { ...given[moves.part], paused: true } }
        : given,
    [given, moves, paused, stopped],
  );
  const printed = useMemo(
    () => print(template, given, writtenBy(controls, values)),
    [template, given, controls, values],
  );

  const ends =
    moves?.how === "once" || (moves?.loop !== undefined && given[moves.loop]?.loop === false);
  const changed = controls.some(
    (control) =>
      keyOf(control) in values && !same(values[keyOf(control)] ?? undefined, control.start),
  );

  function start() {
    setRun((count) => count + 1);
  }
  function change(control: Control, value: unknown) {
    const key = keyOf(control);
    setValues((now) => ({ ...now, [key]: value }));
    setLast((was) => ({ key, count: (was?.count ?? 0) + 1 }));
    setTold("");
    if (control.remount) start();
    if (ends || control.prop === "loop") {
      clearTimeout(replay.current);
      replay.current = setTimeout(start, REPLAY_AFTER);
    }
  }
  function reset() {
    if (!changed) return;
    setValues({});
    setResets((count) => count + 1);
    setLast(undefined);
    setTold("The playground is back to how it opened.");
    start();
  }

  // "Try it" in the props table leads to a control, which may be folded away or still on its way here.
  useEffect(() => {
    let frame = 0;
    const look = () => {
      const id = location.hash.slice(1);
      const sought = controls.find(({ part, prop }) => controlId(part, prop) === id);
      if (!sought) return;
      if (sought.folded) setAll(true);
      cancelAnimationFrame(frame);
      const lead = (tries: number) => {
        const row = document.querySelector(`[data-control="${id}"]`);
        const field =
          row?.querySelector<HTMLElement>(PRESSED) ?? row?.querySelector<HTMLElement>(FIELD);
        if (row && field) show(row, field);
        else if (tries > 0) frame = requestAnimationFrame(() => lead(tries - 1));
      };
      frame = requestAnimationFrame(() => lead(PATIENCE));
    };
    look();
    addEventListener("hashchange", look);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("hashchange", look);
    };
  }, [controls]);

  const folded = controls.filter((control) => control.folded).length;
  const shown = all ? controls : controls.filter((control) => !control.folded);
  const parts = [...new Set(shown.map(({ part }) => part))];
  const canPause = moves ? moves.part !== undefined : endless;
  const held = moves?.part === undefined && paused;

  return (
    <div className="flex flex-col gap-4">
      {moves ? <MotionNote focusId={FIRST_BUTTON} /> : null}
      <section
        aria-labelledby="playground"
        data-panel=""
        className="@container overflow-clip rounded-xl border border-border bg-background"
      >
        <h2 id="playground" className="sr-only">
          Playground
        </h2>
        <noscript>
          <style>{WITHOUT_SCRIPT}</style>
        </noscript>
        <div className="@3xl:flex">
          {/* No box of its own while the controls stand under it, or the stage would let go of the
              window's edge at its end instead of the panel's. */}
          <div className="@max-3xl:contents min-w-0 flex-1">
            <div
              ref={box}
              data-panel-stage={stage}
              data-low={low ? "" : undefined}
              data-moves={moves?.how ?? "always"}
              data-told={stopped === undefined ? undefined : ""}
              data-stopped={held && !ends ? "" : undefined}
              className={cn(
                // The stage is the window of what stands on it: a bar that is fixed to the window's edge
                // would lie under the site's own header.
                "contain-layout",
                "relative flex min-w-0 flex-col bg-background @3xl:sticky @3xl:top-(--head) @3xl:h-full",
                // Beside a long column of controls it stays in sight, and the piece near its top.
                stage !== "fill" &&
                  "@3xl:max-h-[clamp(20rem,100svh-var(--head)-3rem,30rem)] @3xl:min-h-fit",
                low && "@max-3xl:sticky @max-3xl:top-(--head) @max-3xl:z-10",
              )}
            >
              {canPause || ends ? (
                <div
                  data-needs-script=""
                  data-panel-button=""
                  className="absolute end-3 top-3 z-10 flex gap-2 motion-reduce:hidden"
                >
                  {ends ? (
                    <Button
                      id={FIRST_BUTTON}
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setStopped(false);
                        start();
                      }}
                    >
                      <span>
                        {sitePaused && stopped === undefined ? "Play" : "Play again"}
                        <span className="sr-only"> {title}</span>
                      </span>
                    </Button>
                  ) : null}
                  {canPause ? (
                    <Button
                      id={ends ? undefined : FIRST_BUTTON}
                      variant="outline"
                      size="sm"
                      onClick={() => setStopped(!paused)}
                    >
                      <span>
                        {paused ? "Play" : "Pause"}
                        <span className="sr-only"> {title}</span>
                      </span>
                    </Button>
                  ) : null}
                </div>
              ) : null}
              <MadeUpLinks
                className={cn(
                  stages[stage],
                  stage !== "fill" && (canPause || ends) && "@max-md:pt-14",
                )}
              >
                <Safe key={run} given={onStage}>
                  <GivenContext value={onStage}>{children}</GivenContext>
                </Safe>
              </MadeUpLinks>
            </div>
          </div>
          {/* Its colours are neutral: what has colour is the piece on the stage. */}
          {/* biome-ignore lint/a11y/useSemanticElements: the parts in it are fieldsets already */}
          <div
            role="group"
            aria-label={`${title} props`}
            data-panel-controls=""
            data-needs-script=""
            className="relative flex flex-col gap-5 border-border border-t bg-background p-4 @3xl:w-72 @3xl:shrink-0 @3xl:border-s @3xl:border-t-0"
            onFocus={({ target }) => {
              if (target.matches(":focus-visible")) target.scrollIntoView({ block: "nearest" });
            }}
          >
            <Button
              variant="ghost"
              size="sm"
              disabled={!changed}
              focusableWhenDisabled
              onClick={reset}
              className="absolute end-2 top-2.5 h-7 px-2.5 text-muted-foreground"
            >
              Reset
            </Button>
            {parts.map((part, index) => (
              <fieldset key={part} className="min-w-0">
                <legend
                  className={cn(
                    "wrap-break-word pb-3 font-semibold text-sm",
                    // Beside Reset.
                    index === 0 ? "max-w-[calc(100%-3.5rem)]" : "max-w-full",
                  )}
                >
                  <WithBreaks>{part}</WithBreaks>
                </legend>
                <div className="grid items-start gap-x-8 gap-y-3.5 @md:@max-3xl:grid-cols-2">
                  {shown.flatMap((control) =>
                    control.part === part ? (
                      <div
                        key={`${control.prop} ${resets}`}
                        data-control={controlId(control.part, control.prop)}
                        className="min-w-0 rounded-md"
                      >
                        <ControlFor
                          control={control}
                          value={keyOf(control) in values ? values[keyOf(control)] : control.start}
                          onChange={(value) => change(control, value)}
                        />
                      </div>
                    ) : (
                      []
                    ),
                  )}
                </div>
              </fieldset>
            ))}
            {folded > 0 ? (
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                aria-expanded={all}
                onClick={() => setAll(!all)}
              >
                {all ? "Show fewer" : `${folded} more`}
              </Button>
            ) : null}
          </div>
        </div>
        {moves ? (
          <p className="hidden border-border border-t px-4 py-3 text-muted-foreground text-sm motion-reduce:block">
            Your system asks for less motion, so this stays still, as it will for visitors who ask
            the same.{" "}
            <SiteLink
              href="/docs/motion/#reduced-motion"
              className="rounded-sm text-foreground underline decoration-border underline-offset-4 focus-visible:outline-hidden hover:decoration-current focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              How to see it move
            </SiteLink>
          </p>
        ) : null}
        <p role="status" className="sr-only">
          {told}
        </p>
        <div className="border-border border-t">
          <PanelCode printed={printed} last={last} />
        </div>
      </section>
    </div>
  );
}
