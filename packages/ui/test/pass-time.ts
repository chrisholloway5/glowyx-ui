import { act } from "@testing-library/react";
import { vi } from "vitest";

/**
 * Lets fake time go by in steps, each of them drawn. React 18 draws only when `act` ends, so within a
 * single one a timer that starts with a drawing would begin too late. 0 runs what is due by now.
 */
export async function passTime(ms: number, step = 100): Promise<void> {
  let left = ms;
  do {
    const next = Math.min(step, left);
    await act(() => vi.advanceTimersByTimeAsync(next));
    left -= next;
  } while (left > 0);
}
