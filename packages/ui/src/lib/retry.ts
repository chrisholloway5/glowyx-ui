interface BackoffOptions {
  /** The pause after the first failure, in milliseconds. Default `500`. */
  delay?: number | undefined;
  /** How many times longer each pause is than the one before. Default `2`. */
  factor?: number | undefined;
  /** The longest pause, in milliseconds. Default `30000`. */
  maxDelay?: number | undefined;
  /**
   * The share of a pause that is left to chance, from 0 to 1, so that everybody who was cut off at
   * once doesn't come back at once. It only shortens a pause. Default `0.5`.
   */
  jitter?: number | undefined;
}

export interface RetryOptions extends BackoffOptions {
  /** How often to try in all, the first time included. Default `4`. */
  attempts?: number | undefined;
  /**
   * Whether to try again after this error. A number is the pause in milliseconds, for a server's
   * Retry-After; `maxDelay` doesn't shorten it. Default: after every error but an `AbortError`.
   */
  shouldRetry?: ((error: unknown, attempt: number) => boolean | number) | undefined;
  /** Stops it, also in the middle of a pause. */
  signal?: AbortSignal | undefined;
}

/** What each try is given. */
interface Attempt {
  /** 1 at the first try. */
  attempt: number;
  /** Hand it on to `fetch`, so that stopping also ends the request. */
  signal: AbortSignal;
}

/** A longer time makes setTimeout run at once. */
const LONGEST = 2 ** 31 - 1;

/** The number, or the default where it is missing, negative or no number. */
const orElse = (value: number | undefined, standard: number) =>
  value !== undefined && value >= 0 ? value : standard;

const wasStopped = (error: unknown) =>
  (error as { name?: unknown } | null | undefined)?.name === "AbortError";

/** The pause after the given failed try, in milliseconds. The first try is 1. */
export function backoffDelay(attempt: number, options: BackoffOptions = {}): number {
  const delay = orElse(options.delay, 500);
  const maxDelay = orElse(options.maxDelay, 30_000);
  const jitter = Math.min(1, orElse(options.jitter, 0.5));
  const growth = orElse(options.factor, 2) ** Math.max(0, attempt - 1);
  // After a thousand tries the growth is Infinity, and 0 times that is no number.
  const full = delay === 0 ? 0 : Math.min(maxDelay, delay * growth);
  return full * (1 - jitter * Math.random());
}

/**
 * Resolves after so many milliseconds. When `signal` stops it, it rejects at once with the signal's
 * reason and leaves no timer.
 */
export function wait(ms: number, { signal }: { signal?: AbortSignal | undefined } = {}) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    let left = orElse(ms, 0);
    let timer: ReturnType<typeof setTimeout>;
    const stop = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const next = () => {
      const part = Math.min(left, LONGEST);
      left -= part;
      timer = setTimeout(() => {
        if (left > 0) return next();
        signal?.removeEventListener("abort", stop);
        resolve();
      }, part);
    };
    signal?.addEventListener("abort", stop, { once: true });
    next();
  });
}

/**
 * Runs `task` until it succeeds, with growing pauses in between. The error that comes out is the one
 * of the last try, as it was thrown.
 *
 * Only repeat what may be done twice, and say in `shouldRetry` which errors can't get better, such as
 * a 404:
 *
 * ```ts
 * const order = await retry(({ signal }) => loadOrder(id, signal), {
 *   signal,
 *   shouldRetry: (error) => !(error instanceof HttpError && error.status < 500),
 * });
 * ```
 */
export async function retry<T>(
  task: (attempt: Attempt) => T | PromiseLike<T>,
  options: RetryOptions = {},
): Promise<T> {
  const { shouldRetry = (error) => !wasStopped(error) } = options;
  const signal = options.signal ?? new AbortController().signal;
  const attempts = orElse(options.attempts, 4);
  for (let attempt = 1; ; attempt += 1) {
    signal.throwIfAborted();
    try {
      return await task({ attempt, signal });
    } catch (error) {
      signal.throwIfAborted();
      // Not `>= attempts`: 2.5 tries are two.
      if (attempt + 1 > attempts) throw error;
      const again = shouldRetry(error, attempt);
      if (again === false) throw error;
      const asked = typeof again === "number" && again >= 0;
      await wait(asked ? again : backoffDelay(attempt, options), { signal });
    }
  }
}
