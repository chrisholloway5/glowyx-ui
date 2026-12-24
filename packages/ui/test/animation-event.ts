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
