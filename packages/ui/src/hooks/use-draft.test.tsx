import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDraft, type UseDraftOptions, useDraft } from "./use-draft.js";

interface Values {
  name: string;
  pin?: string;
  files?: File[];
}
type Options = Partial<UseDraftOptions<Values>>;

const NOW = new Date("2026-05-04T09:00:00Z").getTime();
const DAY = 86_400_000;
const empty: Values = { name: "" };

const open = (values: Values = empty, options: Options = {}) => {
  const hook = renderHook(
    (props: { values: Values; options: Options }) =>
      useDraft<Values>({ key: "order", values: props.values, ...props.options }),
    { initialProps: { values, options }, wrapper: StrictMode },
  );
  return {
    ...hook,
    type: (next: Values, more: Options = options) => hook.rerender({ values: next, options: more }),
  };
};
const wait = (ms = 800) => act(() => vi.advanceTimersByTime(ms));
const inStore = (key = "order", store: Storage = localStorage) =>
  JSON.parse(store.getItem(`glowyx-draft-${key}`) ?? "null")?.value ?? null;

/** Fills in a form, waits, and leaves it. */
const leave = (values: Values, options?: Options) => {
  const form = open(empty, options);
  form.type(values);
  wait();
  form.unmount();
};
const otherTab = (value: string | null) => {
  if (value === null) localStorage.removeItem("glowyx-draft-order");
  else localStorage.setItem("glowyx-draft-order", value);
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: "glowyx-draft-order", storageArea: localStorage }),
    );
  });
};

function Form() {
  return <>{String(useDraft({ key: "order", values: empty }).found)}</>;
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("storing", () => {
  it("stores nothing while the values equal the first ones", () => {
    const set = vi.spyOn(Storage.prototype, "setItem");
    const { result, type } = open({ name: "Ada" });
    type({ name: "Ada" });
    wait();
    window.dispatchEvent(new Event("pagehide"));
    expect(set).not.toHaveBeenCalled();
    expect(result.current.savedAt).toBeNull();
  });

  it("stores once, 800 ms after the last change, however often the form renders", () => {
    const set = vi.spyOn(Storage.prototype, "setItem");
    const { result, type } = open();
    type({ name: "A" });
    wait(500);
    type({ name: "Ad" });
    wait(500);
    expect(set).not.toHaveBeenCalled();
    type({ name: "Ad" });
    wait(300);
    expect(set).toHaveBeenCalledTimes(1);
    expect(inStore()).toEqual({ name: "Ad" });
    expect(result.current.savedAt).toBe(NOW + 1300);
  });

  it("stores at once when the page is hidden or the form is left", () => {
    const { type, unmount } = open();
    type({ name: "Ada" });
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(inStore()).toEqual({ name: "Ada" });
    type({ name: "Ada L" });
    unmount();
    expect(inStore()).toEqual({ name: "Ada L" });
  });

  it("removes its draft when everything is taken back", () => {
    const { result, type } = open();
    type({ name: "Ada" });
    wait();
    type(empty);
    wait();
    expect(inStore()).toBeNull();
    expect(result.current.savedAt).toBeNull();
  });

  it("never stores what is left out, nor a file", () => {
    const { type } = open(empty, { omit: ["pin"] });
    type({ name: "Ada", pin: "1234", files: [new File(["x"], "x.txt")] });
    wait();
    expect(JSON.stringify(localStorage)).not.toContain("1234");
    expect(inStore()).toEqual({ name: "Ada", files: [] });
  });

  it("leaves the form working when the store is full or forbidden", () => {
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    const { result, type, unmount } = open();
    type({ name: "Ada" });
    wait();
    expect(set).toHaveBeenCalled();
    expect(result.current).toMatchObject({ found: null, savedAt: null });
    unmount();

    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("Forbidden", "SecurityError");
    });
    const other = open();
    other.type({ name: "Ada" });
    wait();
    act(() => other.result.current.clear());
    expect(other.result.current).toMatchObject({ found: null, savedAt: null });
  });

  it("keeps two records apart when the key changes, and does nothing without one", () => {
    const { result, type } = open({ name: "One" }, { key: "1" });
    type({ name: "One, changed" }, { key: "1" });
    type({ name: "Two" }, { key: "2" });
    wait();
    expect(inStore("1")).toEqual({ name: "One, changed" });
    expect(inStore("2")).toBeNull();
    expect(result.current).toMatchObject({ found: null, savedAt: null });
    // The record is still loading. What arrives is no change of the person's.
    type(empty, { key: undefined });
    type({ name: "Three" }, { key: "3" });
    wait();
    expect(inStore("3")).toBeNull();
  });
});

describe("the offer", () => {
  it("offers what an earlier visit left, with what was left out as the form has it", () => {
    leave({ name: "Ada", pin: "1234" }, { omit: ["pin"] });
    const { result, type } = open({ name: "", pin: "9" }, { omit: ["pin"] });
    const { found } = result.current;
    expect(found).toEqual({ values: { name: "Ada", pin: "9" }, savedAt: NOW + 800 });
    expect(result.current.savedAt).toBeNull();
    let values = empty;
    act(() => {
      values = result.current.restore();
    });
    expect(values).toEqual({ name: "Ada", pin: "9" });
    expect(result.current).toMatchObject({ found: null, savedAt: NOW + 800 });
    type(values);
    wait();
    expect(inStore()).toEqual({ name: "Ada" });
  });

  it("removes a draft that is turned down, but not what was typed meanwhile", () => {
    leave({ name: "Ada" });
    const first = open();
    act(() => first.result.current.discard());
    expect(first.result.current.found).toBeNull();
    expect(inStore()).toBeNull();
    first.type({ name: "Bo" });
    first.unmount();

    const second = open();
    second.type({ name: "Cy" });
    wait();
    expect(second.result.current.found?.values.name).toBe("Bo");
    act(() => second.result.current.discard());
    expect(inStore()).toEqual({ name: "Cy" });
  });

  it("keeps an offer that has no answer while the form is untouched", () => {
    leave({ name: "Ada" });
    open().unmount();
    expect(open().result.current.found?.values.name).toBe("Ada");
  });

  it("takes an offer back while the next record is loading", () => {
    leave({ name: "Ada" });
    const { result, type } = open();
    expect(result.current.found).not.toBeNull();
    type(empty, { key: undefined });
    expect(result.current).toMatchObject({ found: null, savedAt: null });
    expect(result.current.restore()).toBe(empty);
  });

  it("throws away an old draft, one of another version, one that says nothing new, and rubbish", () => {
    leave({ name: "Ada" });
    expect(open(empty, { version: 2 }).result.current.found).toBeNull();
    expect(inStore()).toBeNull();

    leave({ name: "Ada" });
    vi.setSystemTime(NOW + 15 * DAY);
    expect(open().result.current.found).toBeNull();

    leave({ name: "Ada" });
    expect(open({ name: "Ada" }).result.current.found).toBeNull();

    localStorage.setItem("glowyx-draft-order", "{");
    expect(open().result.current.found).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it("offers nothing after sending, also when the form is emptied then", () => {
    const { result, type, unmount } = open();
    type({ name: "Ada" });
    wait();
    type({ name: "Ada L" });
    act(() => result.current.clear());
    expect(result.current.savedAt).toBeNull();
    window.dispatchEvent(new Event("pagehide"));
    type(empty);
    wait();
    unmount();
    expect(inStore()).toBeNull();
    expect(open().result.current.found).toBeNull();
  });

  it("begins a new draft after a save on a page that stays open", () => {
    const { result, type } = open();
    type({ name: "Ada" });
    act(() => result.current.clear());
    type({ name: "Ada L" });
    wait();
    expect(inStore()).toEqual({ name: "Ada L" });
    type({ name: "Ada" });
    wait();
    expect(inStore()).toBeNull();
  });

  it("follows another tab", () => {
    leave({ name: "Ada" });
    const text = localStorage.getItem("glowyx-draft-order");
    localStorage.clear();
    const { result, type } = open();
    type({ name: "Bo" });
    wait();
    otherTab(text);
    expect(result.current.found?.values.name).toBe("Ada");
    expect(result.current.savedAt).toBeNull();
    otherTab(null);
    expect(result.current.found).toBeNull();
  });

  it("is cleared from anywhere, in both stores", () => {
    leave({ name: "Ada" }, { store: "session" });
    expect(inStore("order", sessionStorage)).toEqual({ name: "Ada" });
    clearDraft("order");
    expect(sessionStorage).toHaveLength(0);

    const { type, unmount } = open();
    type({ name: "Ada" });
    act(() => clearDraft("order"));
    unmount();
    expect(inStore()).toBeNull();
  });

  it("finds nothing on a server", () => {
    leave({ name: "Ada" });
    expect(renderToString(<Form />)).toBe("null");
  });
});
