import { act, renderHook } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { encodeRemembered } from "../lib/remembered.js";
import { type UseDismissedOptions, useDismissed } from "./use-dismissed.js";

const NOW = new Date("2026-05-04T09:00:00Z").getTime();
const DAY = 86_400_000;

let count = 0;
let key = "";

const use = (name: string | undefined, options: UseDismissedOptions = {}) =>
  renderHook((props: UseDismissedOptions) => useDismissed(name, props), { initialProps: options });

const drawn = vi.fn();

function Note({ name, ...options }: UseDismissedOptions & { name: string | undefined }) {
  const { dismissed, known } = useDismissed(name, options);
  if (!known || dismissed) return null;
  drawn();
  return <p>Summer opening hours</p>;
}

/** What a server sends, taken over by the browser. */
async function hydrate(note: React.ReactElement) {
  const box = document.body.appendChild(document.createElement("div"));
  box.innerHTML = renderToString(note);
  const server = box.textContent;
  drawn.mockClear();
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(box, note, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  const browser = box.textContent;
  act(() => root.unmount());
  box.remove();
  return { server, browser };
}

beforeEach(() => {
  count += 1;
  key = `note-${count}`;
  drawn.mockClear();
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("useDismissed", () => {
  it("isn't drawn for one frame when it was closed before", async () => {
    localStorage.setItem(key, encodeRemembered(true, undefined));
    expect(await hydrate(<Note name={key} />)).toEqual({ server: "", browser: "" });
    expect(drawn).not.toHaveBeenCalled();
  });

  it("is drawn once it is known that nobody closed it", async () => {
    expect(await hydrate(<Note name={key} />)).toEqual({
      server: "",
      browser: "Summer opening hours",
    });
  });

  it("closes at once, twice too, and comes back by hand", () => {
    const { result } = use(key);
    act(() => result.current.dismiss());
    act(() => result.current.dismiss());
    expect(result.current).toMatchObject({ dismissed: true, known: true });
    act(() => result.current.restore());
    expect(result.current.dismissed).toBe(false);
  });

  it("shows again with another version, and after its days", () => {
    localStorage.setItem(key, encodeRemembered(true, 1));
    const { result, rerender } = use(key, { version: 1, days: 30 });
    expect(result.current.dismissed).toBe(true);
    rerender({ version: 2, days: 30 });
    expect(result.current.dismissed).toBe(false);
    vi.setSystemTime(NOW + 31 * DAY);
    expect(use(key, { version: 1, days: 30 }).result.current.dismissed).toBe(false);
  });

  it("follows another piece, and a restore in another tab", () => {
    const one = use(key);
    const two = use(key);
    act(() => one.result.current.dismiss());
    expect(two.result.current.dismissed).toBe(true);
    act(() => void window.dispatchEvent(new Event("pagehide")));
    localStorage.removeItem(key);
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key })));
    expect(one.result.current.dismissed).toBe(false);
    expect(two.result.current.dismissed).toBe(false);
  });

  it("closes when storing fails", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    const { result } = use(key);
    act(() => result.current.dismiss());
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.dismissed).toBe(true);
  });

  it("is over for everybody after until, also while the page is open", () => {
    const { result } = use(key, { until: new Date(NOW + 5000) });
    expect(result.current).toMatchObject({ dismissed: false, known: true });
    act(() => vi.advanceTimersByTime(5001));
    expect(result.current.dismissed).toBe(true);
    act(() => result.current.restore());
    expect(result.current.dismissed).toBe(true);
  });

  it("leaves a page that was built before until to the reader's clock", async () => {
    const until = new Date(NOW - 1);
    for (const name of [key, undefined]) {
      expect(await hydrate(<Note name={name} until={until} />)).toEqual({
        server: "",
        browser: "",
      });
    }
    expect(drawn).not.toHaveBeenCalled();
  });

  it("is drawn by a server that knows, or without a key", async () => {
    const text = "Summer opening hours";
    expect(renderToString(<Note name={key} serverValue={false} />)).toContain(text);
    expect(renderToString(<Note name={key} serverValue />)).toBe("");
    expect(await hydrate(<Note name={undefined} />)).toEqual({ server: text, browser: text });
  });

  it("lasts until the page is left without a key", () => {
    const write = vi.spyOn(Storage.prototype, "setItem");
    const { result } = use(undefined);
    act(() => result.current.dismiss());
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.dismissed).toBe(true);
    expect(write).not.toHaveBeenCalled();
  });
});
