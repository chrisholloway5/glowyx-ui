import { act, render, renderHook, screen } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../test/pass-time.js";
import { type UseLoadOptions, type UseLoadRequest, useLoad } from "./use-load.js";

/** A load whose answers the test gives by hand. */
function server() {
  const calls: {
    key: string;
    signal: AbortSignal;
    give: (data: string) => Promise<void>;
    fail: (error: unknown) => Promise<void>;
  }[] = [];
  const load = vi.fn(
    ({ key, signal }: UseLoadRequest) =>
      new Promise<string>((resolve, reject) => {
        calls.push({
          key,
          signal,
          give: (data) => act(async () => resolve(data)),
          fail: (error) => act(async () => reject(error)),
        });
      }),
  );
  const call = (index: number) => calls[index] as (typeof calls)[number];
  return { load, calls, call };
}

function part(
  key: string | null,
  load: ReturnType<typeof server>["load"],
  options?: UseLoadOptions<string>,
) {
  return renderHook((props: { key: string | null }) => useLoad<string>(props.key, load, options), {
    initialProps: { key },
    wrapper: StrictMode,
  });
}

const tick = () => act(async () => {});

afterEach(() => {
  vi.useRealTimers();
});

const serverLoad = vi.fn(async () => "no");

function OnServer({ id = "server" }: { id?: string | null | undefined }) {
  const { status } = useLoad(id, serverLoad);
  return createElement("p", null, status);
}

interface PartProps {
  id: string;
  load: (request: UseLoadRequest) => Promise<string>;
}

function Inner({ id, load }: PartProps) {
  return createElement("p", null, useLoad(id, load).status);
}

/** As in many an app: a word while it loads, and then what uses the same key. */
function Outer({ id, load }: PartProps) {
  const { status, stop } = useLoad(id, load);
  return status === "loading"
    ? createElement("button", { type: "button", onClick: stop }, "Stop")
    : createElement(Inner, { id, load });
}

describe("useLoad", () => {
  it("loads once under StrictMode, and shares it between two parts with one key", async () => {
    const { load, call } = server();
    const one = part("shared", load);
    const two = part("shared", load);
    expect(load).toHaveBeenCalledTimes(1);
    expect(one.result.current).toMatchObject({ status: "loading", data: undefined });
    await call(0).give("Ada");
    expect(one.result.current).toMatchObject({ status: "success", data: "Ada", isStale: false });
    expect(two.result.current.data).toBe("Ada");
    one.unmount();
    two.unmount();
  });

  it("keeps the old value while the new key loads, and drops the answer of a key that was left", async () => {
    const { load, call } = server();
    const hook = part("a", load);
    await call(0).give("A");
    hook.rerender({ key: "b" });
    expect(hook.result.current).toMatchObject({ data: "A", status: "loading", isStale: true });
    hook.rerender({ key: "c" });
    await tick();
    expect(call(1).signal.aborted).toBe(true);
    await call(2).give("C");
    await call(1).give("B");
    expect(hook.result.current).toMatchObject({ data: "C", isStale: false });
  });

  it("shows no old value with keepPrevious off, after a failure of the new key, or without a key", async () => {
    const { load, call } = server();
    const bare = part("k1", load, { keepPrevious: false });
    await call(0).give("one");
    bare.rerender({ key: "k2" });
    expect(bare.result.current.data).toBeUndefined();
    bare.unmount();

    const other = server();
    const hook = part("k3", other.load, { initial: "none yet" });
    expect(hook.result.current).toMatchObject({ data: "none yet", isStale: true });
    await other.call(0).give("three");
    hook.rerender({ key: "k4" });
    await other.call(1).fail(new Error("no"));
    expect(hook.result.current).toMatchObject({ data: "none yet", status: "error" });
    hook.rerender({ key: null });
    expect(hook.result.current).toMatchObject({ data: "none yet", status: "idle" });
    hook.rerender({ key: "k5" });
    // Nothing from before the key was taken away.
    expect(hook.result.current.data).toBe("none yet");
  });

  it("ends the request when the last part goes, and says nothing after", async () => {
    const { load, call } = server();
    const one = part("gone", load);
    const two = part("gone", load);
    one.unmount();
    await tick();
    expect(call(0).signal.aborted).toBe(false);
    const { reload, set, stop } = two.result.current;
    two.unmount();
    await tick();
    expect(call(0).signal.aborted).toBe(true);
    await reload();
    set("late");
    stop();
    expect(load).toHaveBeenCalledTimes(1);
    const again = part("gone", load);
    expect(again.result.current.data).toBeUndefined();
  });

  it("fails, keeps the data on a second failure, tries again and is right", async () => {
    const { load, call } = server();
    const hook = part("fail", load);
    await call(0).fail(new Error("offline"));
    expect(hook.result.current.status).toBe("error");
    expect((hook.result.current.error as Error).message).toBe("offline");
    act(() => void hook.result.current.reload());
    expect(hook.result.current).toMatchObject({ status: "loading", error: undefined });
    await call(1).give("right");
    act(() => void hook.result.current.reload());
    await call(2).fail(new Error("again"));
    expect(hook.result.current).toMatchObject({ data: "right", status: "error", isStale: true });
  });

  it("tries by itself as often as it is told to", async () => {
    vi.useFakeTimers();
    let fails = 2;
    const load = vi.fn(async () => {
      if (fails-- > 0) throw new Error("not yet");
      return "there";
    });
    const hook = renderHook(() => useLoad("tries", load, { tries: 2 }));
    await passTime(5000);
    expect(load).toHaveBeenCalledTimes(3);
    expect(hook.result.current.data).toBe("there");
  });

  it("resolves reload when the answer is there, also when another reload took its place", async () => {
    const { load, call } = server();
    const hook = part("reload", load);
    await call(0).give("one");
    const done = vi.fn();
    act(() => void hook.result.current.reload().then(done));
    act(() => void hook.result.current.reload().then(done));
    expect(call(1).signal.aborted).toBe(true);
    await tick();
    expect(done).not.toHaveBeenCalled();
    await call(2).give("three");
    expect(done).toHaveBeenCalledTimes(2);
    act(() => void hook.result.current.reload().then(done));
    act(() => hook.result.current.stop());
    await tick();
    expect(done).toHaveBeenCalledTimes(3);
  });

  it("stops, and sets a value over a late answer", async () => {
    const { load, call } = server();
    const hook = part("stop", load);
    act(() => hook.result.current.stop());
    expect(hook.result.current.status).toBe("idle");
    expect(call(0).signal.aborted).toBe(true);
    await call(0).give("late");
    expect(hook.result.current.data).toBeUndefined();
    act(() => hook.result.current.stop());

    act(() => void hook.result.current.reload());
    act(() => hook.result.current.set("mine"));
    await call(1).give("theirs");
    expect(hook.result.current).toMatchObject({ data: "mine", status: "success" });
    act(() => hook.result.current.set((old) => `${old}!`));
    expect(hook.result.current.data).toBe("mine!");
    act(() => void hook.result.current.reload());
    act(() => hook.result.current.stop());
    expect(hook.result.current).toMatchObject({ data: "mine!", status: "success" });
  });

  it("doesn't let an old set reach the next key", async () => {
    const { load, call } = server();
    const hook = part("old-1", load);
    await call(0).give("one");
    const { set, reload } = hook.result.current;
    hook.rerender({ key: "old-2" });
    await tick();
    act(() => set("late save"));
    await act(() => reload());
    await call(1).give("two");
    expect(hook.result.current.data).toBe("two");
  });

  it("keeps an answer fresh for a part that comes later, and no longer", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => "kept");
    const options = { freshFor: 1000 };
    const one = renderHook(() => useLoad("fresh", load, options));
    await passTime(0);
    one.unmount();
    await passTime(500);
    const two = renderHook(() => useLoad("fresh", load, options));
    expect(two.result.current.data).toBe("kept");
    expect(load).toHaveBeenCalledTimes(1);
    two.unmount();
    await passTime(2000);
    renderHook(() => useLoad("fresh", load, options));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("stays with a part that comes back, though two had left it together", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => "kept");
    const options = { freshFor: 1000 };
    const both = renderHook(() => [useLoad("both", load, options), useLoad("both", load, options)]);
    await passTime(0);
    both.unmount();
    await passTime(500);
    const back = renderHook(() => useLoad("both", load, options));
    expect(back.result.current).toMatchObject({ data: "kept", status: "success" });
    await passTime(2000);
    back.rerender();
    expect(back.result.current).toMatchObject({ data: "kept", status: "success" });
    await act(() => back.result.current.reload());
    expect(load).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["an answer", () => "there"],
    [
      "a failure",
      () => {
        throw new Error("no");
      },
    ],
  ])("doesn't ask without end when a part is only drawn after %s", async (name, answer) => {
    vi.useFakeTimers();
    const load = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return answer();
    });
    const page = render(createElement(Outer, { id: name, load }));
    await passTime(200, 10);
    expect(load).toHaveBeenCalledTimes(1);
    expect(page.container.textContent).toMatch(/success|error/);
  });

  it("stays stopped when that draws another part", async () => {
    const { load } = server();
    const page = render(createElement(Outer, { id: "halted", load }));
    act(() => screen.getByRole("button", { name: "Stop" }).click());
    await tick();
    expect(load).toHaveBeenCalledTimes(1);
    expect(page.container.textContent).toBe("idle");
  });

  it("asks again for a later part without freshFor, and shows what there is", async () => {
    vi.useFakeTimers();
    const { load, call } = server();
    part("later", load);
    await call(0).give("first");
    await passTime(1000);
    const two = part("later", load);
    expect(two.result.current).toMatchObject({ data: "first", status: "loading" });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("loads again when the window is come back to", async () => {
    const { load, call } = server();
    const hook = part("focus", load, { again: { onFocus: true } });
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(load).toHaveBeenCalledTimes(1);
    await call(0).give("one");
    const state = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(load).toHaveBeenCalledTimes(1);
    state.mockReturnValue("visible");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(load).toHaveBeenCalledTimes(2);
    await call(1).give("two");
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(load).toHaveBeenCalledTimes(3);
    state.mockRestore();
    hook.unmount();
    window.dispatchEvent(new Event("focus"));
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("loads every so often, not twice as often for two parts, and not while hidden", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => "tick");
    const options = { again: { every: 1000 } };
    const one = renderHook(() => useLoad("every", load, options));
    await passTime(500);
    const two = renderHook(() => useLoad("every", load, { ...options, freshFor: 60_000 }));
    expect(load).toHaveBeenCalledTimes(1);
    await passTime(2600);
    // At 1000, 2000 and 3000, not once more for the second part.
    expect(load).toHaveBeenCalledTimes(4);
    const state = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await passTime(3000);
    expect(load).toHaveBeenCalledTimes(4);
    state.mockRestore();
    one.unmount();
    two.unmount();
    await passTime(3000);
    expect(load).toHaveBeenCalledTimes(4);
  });

  it("loads nothing without a key, also when told to look again", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => "no");
    const hook = renderHook(() => useLoad(null, load, { again: { onFocus: true, every: 100 } }));
    window.dispatchEvent(new Event("focus"));
    await passTime(500);
    await act(() => hook.result.current.reload());
    act(() => hook.result.current.set("x"));
    expect(load).not.toHaveBeenCalled();
    expect(hook.result.current).toMatchObject({ status: "idle", data: undefined });
  });

  it("doesn't call a failed answer fresh", async () => {
    vi.useFakeTimers();
    const { load, call } = server();
    const options = { freshFor: 60_000 };
    const one = part("stale", load, options);
    await call(0).give("good");
    act(() => void one.result.current.reload());
    await call(1).fail(new Error("no"));
    await passTime(1000);
    part("stale", load, options);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("does nothing on a server", () => {
    expect(renderToString(createElement(OnServer, { id: null }))).toBe("<p>idle</p>");
    expect(renderToString(createElement(OnServer))).toBe("<p>loading</p>");
    expect(serverLoad).not.toHaveBeenCalled();
  });
});
