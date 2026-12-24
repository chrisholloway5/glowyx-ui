import { describe, few } from "./describe.ts";

/** The animations that run and never end. */
export function endless(): string[] {
  return few(
    document.getAnimations().flatMap((animation) => {
      const { effect, playState } = animation;
      if (playState !== "running" || effect?.getComputedTiming().endTime !== Infinity) return [];
      const target = effect instanceof KeyframeEffect ? effect.target : null;
      const name = animation instanceof CSSAnimation ? animation.animationName : "an animation";
      return [`${name} runs on ${target ? describe(target) : "the page"}`];
    }),
  );
}
