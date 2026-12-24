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
/** The controls in view before "8 more". */
const SHOWN = 8;
/** Long enough that a slider's last step is the one that is seen. */
const REPLAY_AFTER = 300;

/** Nothing opens folded code then, and no control does anything. */
const WITHOUT_SCRIPT =
  "[data-panel] [data-needs-script]{display:none!important}[data-folded] pre{max-height:none!important}[data-code-head]{display:inline!important}[data-panel-code]::after{display:none}";

const stages: Readonly<Record<Stage, string>> = {
  center:
    "panel-light flex min-h-40 flex-1 flex-col items-center justify-center-safe p-6 @md:min-h-64 @3xl:min-h-80",
  wide: "flex min-h-40 w-full flex-1 flex-col items-center justify-center-safe p-4 @md:min-h-64 @md:p-8 @3xl:min-h-80",
  fill: "grid min-h-56 flex-1 *:min-h-full @md:min-h-80",
};

/** A piece that throws leaves the code and the controls standing. */
class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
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

const isEndless = (animation: Animation) =>
  animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY;

/** Whether an animation of the stylesheet runs on the stage without end, such as a spinner's. */
function useEndless(stage: { readonly current: HTMLElement | null }, asks: boolean) {
  const [endless, setEndless] = useState(false);
  useEffect(() => {
    const element = stage.current;
    if (!element || !asks || !element.getAnimations) return;
    const look = () => setEndless(element.getAnimations({ subtree: true }).some(isEndless));
    look();
    const events = ["animationstart", "animationend", "animationcancel"] as const;
    for (const name of events) element.addEventListener(name, look);
    return () => {
      for (const name of events) element.removeEventListener(name, look);
    };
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

  // "Try it" in the props table leads to a control, which may be among those that aren't in view.
  useEffect(() => {
    const folded = controls.slice(SHOWN).map(({ part, prop }) => `#${controlId(part, prop)}`);
    const look = () => {
      if (!folded.includes(location.hash)) return;
      setAll(true);
      const { hash } = location;
      requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    };
    look();
    addEventListener("hashchange", look);
    return () => removeEventListener("hashchange", look);
  }, [controls]);

  // One more isn't worth a button.
  const folds = controls.length > SHOWN + 1;
  const shown = folds && !all ? controls.slice(0, SHOWN) : controls;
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
              data-moves={moves?.how ?? "always"}
              data-told={stopped === undefined ? undefined : ""}
              data-stopped={held && !ends ? "" : undefined}
              className={cn(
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
                <Safe key={run}>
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
            {parts.map((part) => (
              <fieldset key={part} className="min-w-0">
                <legend className="wrap-anywhere max-w-[calc(100%-4rem)] pb-3 font-semibold text-sm">
                  {part}
                </legend>
                <div className="grid items-start gap-x-8 gap-y-3.5 @md:@max-3xl:grid-cols-2">
                  {shown.flatMap((control) =>
                    control.part === part ? (
                      <ControlFor
                        key={`${control.prop} ${resets}`}
                        control={control}
                        value={keyOf(control) in values ? values[keyOf(control)] : control.start}
                        onChange={(value) => change(control, value)}
                      />
                    ) : (
                      []
                    ),
                  )}
                </div>
              </fieldset>
            ))}
            {folds ? (
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                aria-expanded={all}
                onClick={() => setAll(!all)}
              >
                {all ? "Show fewer" : `${controls.length - SHOWN} more`}
              </Button>
            ) : null}
          </div>
        </div>
        {moves ? (
          <p className="hidden border-border border-t px-4 py-3 text-muted-foreground text-sm motion-reduce:block">
            Your system asks for less motion, so this stays still, as it will for visitors who ask
            the same.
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
