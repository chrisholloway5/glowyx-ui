/** What `debounce` and `throttle` return. The call itself returns nothing: it may run later, or never. */
export interface RateLimited<Args extends unknown[] = unknown[], This = unknown> {
  (this: This, ...args: Args): void;
  /** Forgets the call that waits, and the pause it waits for. */
  cancel: () => void;
  /** Makes the call that waits now. Does nothing when none waits. */
  flush: () => void;
  /** Whether a call waits. */
  isPending: () => boolean;
}

interface Edges {
  /** Run on the first call. Default `false` for `debounce`, `true` for `throttle`. */
  leading?: boolean | undefined;
  /** Run after the last call, with its arguments. Default `true`. */
  trailing?: boolean | undefined;
}

interface Call<Args, This> {
  self: This;
  args: Args;
}

/** A longer time makes setTimeout run at once. */
const LONGEST = 2 ** 31 - 1;

/** How long a frame may take before the clock stands in for it: a hidden tab draws none. */
const LATE_FRAME = 100;

function checkEdges(name: string, leading: boolean, trailing: boolean): void {
  if (!leading && !trailing) {
    throw new Error(`Glowyx UI: ${name} with leading and trailing both off would never run.`);
  }
}

/**
 * Runs `fn` once the calls have paused for `wait` milliseconds, with the arguments of the last one.
 * With `maxWait` it runs at least that often while calls keep coming.
 */
export function debounce<Args extends unknown[], This = unknown>(
  fn: (this: This, ...args: Args) => unknown,
  wait: number,
  {
    leading = false,
    trailing = true,
    maxWait = Number.POSITIVE_INFINITY,
  }: Edges & { maxWait?: number | undefined } = {},
): RateLimited<Args, This> {
  checkEdges("debounce", leading, trailing);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let held: Call<Args, This> | undefined;
  /** When the last call came. */
  let last = 0;
  /** When it last ran, or when the calls began. */
  let since = 0;

  /** Waits for the end of the calls, or for maxWait if that comes first. */
  function arm(toEnd: number, now: number): void {
    const next = held ? Math.min(toEnd, Math.max(0, since + maxWait - now)) : toEnd;
    clearTimeout(timer);
    timer = setTimeout(
      () => {
        const call = held;
        held = undefined;
        timer = undefined;
        since = Date.now();
        // It was maxWait: the calls may go on, and the next one isn't a first one.
        if (next < toEnd) arm(toEnd - next, since);
        // Last, so that an error leaves everything in order.
        if (call) fn.apply(call.self, call.args);
      },
      Math.min(next, LONGEST),
    );
  }

  function cancel(): void {
    clearTimeout(timer);
    timer = undefined;
    held = undefined;
  }

  function limited(this: This, ...args: Args): void {
    const now = Date.now();
    // By the clock too: the timer of a tab in the background comes late.
    const first = timer === undefined || (!held && now - last > wait);
    // The second is a clock that was set back.
    if (first || now < since) since = now;
    last = now;
    const runs = first ? leading : now - since >= maxWait;
    if (runs) since = now;
    held = trailing && !runs ? { self: this, args } : undefined;
    arm(wait, now);
    if (runs) fn.apply(this, args);
  }

  return Object.assign(limited, {
    cancel,
    flush() {
      const call = held;
      if (!call) return;
      cancel();
      fn.apply(call.self, call.args);
    },
    isPending: () => held !== undefined,
  });
}

/** Calls `done` after so many milliseconds or with the next frame. Returns what stops it. */
function after(wait: number | "frame", done: () => void): () => void {
  if (wait !== "frame") {
    const timer = setTimeout(done, Math.min(wait, LONGEST));
    return () => clearTimeout(timer);
  }
  const drawn = typeof requestAnimationFrame === "function";
  const stop = () => {
    clearTimeout(timer);
    if (drawn) cancelAnimationFrame(frame);
  };
  const next = () => {
    stop();
    done();
  };
  const timer = setTimeout(next, drawn ? LATE_FRAME : 16);
  const frame = drawn ? requestAnimationFrame(next) : 0;
  return stop;
}

/**
 * Runs `fn` at most once in `wait` milliseconds, or once for each frame the browser draws. The last
 * call of a burst always arrives, unless `trailing` is off.
 */
export function throttle<Args extends unknown[], This = unknown>(
  fn: (this: This, ...args: Args) => unknown,
  wait: number | "frame",
  { leading = true, trailing = true }: Edges = {},
): RateLimited<Args, This> {
  checkEdges("throttle", leading, trailing);
  let stop: (() => void) | undefined;
  let held: Call<Args, This> | undefined;
  /** When the time is over by the clock. */
  let due = 0;

  function run(call: Call<Args, This>): void {
    held = undefined;
    open();
    fn.apply(call.self, call.args);
  }

  function open(): void {
    stop?.();
    due = Date.now() + (wait === "frame" ? LATE_FRAME : wait);
    stop = after(wait, () => {
      stop = undefined;
      if (held) run(held);
    });
  }

  return Object.assign(
    function limited(this: This, ...args: Args): void {
      const call = { self: this, args };
      const waits = stop !== undefined && Date.now() <= due;
      if (!waits && (leading || held)) {
        run(call);
        return;
      }
      if (trailing) held = call;
      if (!waits) open();
    },
    {
      cancel() {
        stop?.();
        stop = undefined;
        held = undefined;
      },
      flush() {
        if (held) run(held);
      },
      isPending: () => held !== undefined,
    },
  );
}
