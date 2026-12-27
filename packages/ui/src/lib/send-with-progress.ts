/**
 * What sends large things: a request that tells how far its body has gone, and tries that wait out a
 * lost network.
 */
import { backoffDelay, type RetryOptions, wait } from "./retry.js";

export interface SendWithProgressOptions {
  /** Ends the request, which then rejects with the signal's reason. */
  signal?: AbortSignal | undefined;
  /** How much of the body has gone, from 0 to 100. */
  onProgress?: ((percent: number) => void) | undefined;
  headers?: Record<string, string> | undefined;
  /** Default `"POST"`. */
  method?: string | undefined;
}

/**
 * Sends a body and tells how much of it has gone, which `fetch` can't. Like `fetch` it rejects when
 * no answer comes, and resolves with any status that does.
 */
export function sendWithProgress(
  url: string,
  body: XMLHttpRequestBodyInit,
  { signal, onProgress, headers, method = "POST" }: SendWithProgressOptions = {},
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const request = new XMLHttpRequest();
    const stop = () => request.abort();
    const end = () => signal?.removeEventListener("abort", stop);
    request.open(method, url);
    for (const [name, value] of Object.entries(headers ?? {})) {
      request.setRequestHeader(name, value);
    }
    if (onProgress) {
      request.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress((event.loaded / event.total) * 100);
        }
      };
    }
    request.onload = () => {
      end();
      resolve({ status: request.status, text: request.responseText });
    };
    // The browser itself aborts it when the page is left.
    request.onerror = request.onabort = () => {
      end();
      reject(signal?.aborted ? signal.reason : new TypeError("Failed to send"));
    };
    signal?.addEventListener("abort", stop, { once: true });
    request.send(body);
  });
}

const offline = () => navigator.onLine === false;

function back(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const done = () => {
      signal.removeEventListener("abort", stop);
      resolve();
    };
    const stop = () => {
      window.removeEventListener("online", done);
      reject(signal.reason);
    };
    window.addEventListener("online", done, { once: true });
    signal.addEventListener("abort", stop, { once: true });
  });
}

/** Tries with growing pauses, as `retry` does. Time without a network uses up no try. */
export async function attempt<T>(
  task: () => Promise<T>,
  tries: number,
  signal: AbortSignal,
  shouldRetry: RetryOptions["shouldRetry"] = (error) =>
    (error as Error | undefined)?.name !== "AbortError",
): Promise<T> {
  for (let tried = 1; ; ) {
    signal.throwIfAborted();
    if (offline()) await back(signal);
    try {
      return await task();
    } catch (error) {
      signal.throwIfAborted();
      if (offline()) continue;
      if (tried > tries) throw error;
      const again = shouldRetry(error, tried);
      if (again === false) throw error;
      await wait(typeof again === "number" ? again : backoffDelay(tried), { signal });
      tried += 1;
    }
  }
}
