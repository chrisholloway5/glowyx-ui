import { act } from "@testing-library/react";

/**
 * Two animation frames: then all is over that waits for the next one, such as a popup that takes the
 * focus, or an observer that looks. A time in milliseconds wouldn't do: a busy machine draws late.
 */
export const frames = (): Promise<void> =>
  act(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
