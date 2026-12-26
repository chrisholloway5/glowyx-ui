"use client";

import { cn } from "cn";
import { PauseIcon, PlayIcon } from "lucide-react";
import { forwardRef, type ReactNode, useCallback, useContext, useEffect, useMemo } from "react";
import { MotionScopeContext, type MotionScopeValue } from "../../hooks/use-motion-scope.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button, type ButtonProps } from "../ui/button.js";
import { IconButton } from "../ui/icon-button.js";

export interface MotionScopeProps {
  children?: ReactNode | undefined;
  /** Whether everything inside stands still, when you hold that yourself. */
  paused?: boolean | undefined;
  /** Whether it stands still at first. Default `false`. */
  defaultPaused?: boolean | undefined;
  /** Called when a button in the scope asks for the other state. */
  onPausedChange?: ((paused: boolean) => void) | undefined;
  /** Remembers the answer under this name in the browser, for the next visit and for other open tabs. */
  storageKey?: string | undefined;
}

const parseBoolean = (stored: unknown) => (typeof stored === "boolean" ? stored : undefined);

/**
 * The part of a page that one PauseMotionButton stops: every effect in it that loops, without a prop.
 * It adds no element. A paused scope stops the scopes inside it as well.
 */
export function MotionScope({
  children,
  paused: asked,
  defaultPaused = false,
  onPausedChange,
  storageKey,
}: MotionScopeProps) {
  const outer = useContext(MotionScopeContext);
  // Read in the first commit. Effects wait until they are seen, which is later: a remembered pause
  // comes before anything has moved.
  const { value, setValue } = useRemembered(storageKey, {
    defaultValue: defaultPaused,
    parse: parseBoolean,
  });
  const paused = (asked ?? value) || outer?.paused === true;

  const setPaused = useCallback(
    (next: boolean) => {
      setValue(next);
      onPausedChange?.(next);
      // What the scope around it stopped can't go on alone, and a button that does nothing is broken.
      if (!next && outer?.paused) outer.setPaused(false);
    },
    [setValue, onPausedChange, outer],
  );
  const scope = useMemo<MotionScopeValue>(() => ({ paused, setPaused }), [paused, setPaused]);

  return <MotionScopeContext.Provider value={scope}>{children}</MotionScopeContext.Provider>;
}

export interface PauseMotionButtonOwnProps {
  /** How much it stands out. `outline` is for a place over a picture. Default `"ghost"`. */
  variant?: "ghost" | "outline" | "secondary" | undefined;
  /** `sm` is 32px high, `md` 40px, `lg` 44px. Default `"sm"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Leaves the words to a tooltip and to screen readers. Default `false`. */
  iconOnly?: boolean | undefined;
  /** Default `"Pause motion"`. */
  pauseLabel?: string | undefined;
  /** Default `"Resume motion"`. */
  resumeLabel?: string | undefined;
}

export type PauseMotionButtonProps = PauseMotionButtonOwnProps &
  Omit<ButtonProps, keyof PauseMotionButtonOwnProps | "aria-label" | "children" | "loading">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

function warnOfNoScope() {
  if (warned) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned = true;
  console.warn("PauseMotionButton: there is no MotionScope around it, so it has nothing to stop.");
}

const glyph =
  "col-start-1 row-start-1 size-4 fill-current transition-[opacity,scale] duration-150 motion-reduce:transition-none data-hidden:scale-50 data-hidden:opacity-0";

/** Both signs in one place, so that one can fade into the other. */
function Glyphs({ paused }: { paused: boolean }) {
  return (
    <span aria-hidden="true" data-slot="pause-motion-glyphs" className="grid">
      <PauseIcon data-hidden={paused ? "" : undefined} className={cn("glowyx", glyph)} />
      <PlayIcon data-hidden={paused ? undefined : ""} className={cn("glowyx", glyph)} />
    </span>
  );
}

/**
 * Stops everything in the nearest MotionScope that moves by itself, and lets it go on. Its words say
 * what it does next, so it has no `aria-pressed`: "Resume motion, pressed" would say two things.
 * Nothing is drawn for a reader who asked for reduced motion, since nothing moves then.
 */
export const PauseMotionButton = forwardRef<HTMLElement, PauseMotionButtonProps>(
  function PauseMotionButton(
    {
      variant = "ghost",
      size = "sm",
      iconOnly = false,
      pauseLabel = "Pause motion",
      resumeLabel = "Resume motion",
      onClick,
      className,
      ...props
    },
    ref,
  ) {
    const scope = useContext(MotionScopeContext);
    const still = useReducedMotion();
    const missing = scope === null;
    useEffect(() => {
      if (missing) warnOfNoScope();
    }, [missing]);
    if (!scope || still) return null;

    const { paused, setPaused } = scope;
    const shared = {
      ...props,
      ref,
      variant,
      size,
      "data-slot": "pause-motion-button",
      "data-paused": paused ? "" : undefined,
      // Before React has started, the system's setting still counts.
      className: mergeClassName("motion-reduce:hidden", className),
      onClick: ((event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setPaused(!paused);
      }) satisfies ButtonProps["onClick"],
    };

    if (iconOnly) {
      return (
        <IconButton {...shared} label={paused ? resumeLabel : pauseLabel}>
          <Glyphs paused={paused} />
        </IconButton>
      );
    }
    return (
      <Button {...shared}>
        <Glyphs paused={paused} />
        {/* As wide as the longer of the two, or what stands beside it would move with every press. */}
        <span data-slot="pause-motion-words" className="grid text-start">
          {[pauseLabel, resumeLabel].map((label, index) => {
            const shown = (index === 1) === paused;
            return (
              <span
                key={index === 0 ? "pause" : "resume"}
                data-slot="pause-motion-label"
                aria-hidden={shown ? undefined : true}
                className={cn("col-start-1 row-start-1", !shown && "invisible")}
              >
                {label}
              </span>
            );
          })}
        </span>
      </Button>
    );
  },
);
