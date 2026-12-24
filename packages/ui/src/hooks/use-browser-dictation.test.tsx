import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseBrowserDictationOptions, useBrowserDictation } from "./use-browser-dictation.js";

type Words = [text: string, isFinal: boolean];

let listeners: FakeRecognition[] = [];
/** Whether it says that it ended after `stop`. */
let ends = true;

class FakeRecognition {
  lang = "";
  continuous = false;
  interimResults = false;
  running = false;
  onstart?: () => void;
  onsoundstart?: () => void;
  onresult?: (event: unknown) => void;
  onerror?: (event: unknown) => void;
  onend?: () => void;
  constructor() {
    listeners.push(this);
  }
  start() {
    this.running = true;
  }
  stop = vi.fn(() => {
    if (ends) this.end();
  });
  abort = vi.fn(() => {
    this.fail("aborted");
  });
  allow() {
    this.onstart?.();
  }
  say(...words: Words[]) {
    const results = words.map(([transcript, isFinal]) =>
      Object.assign([{ transcript }], { isFinal }),
    );
    this.onresult?.({ resultIndex: 0, results });
  }
  fail(error: string) {
    this.onerror?.({ error });
    this.end();
  }
  end() {
    if (!this.running) return;
    this.running = false;
    this.onend?.();
  }
}

const listener = () => {
  const last = listeners.at(-1);
  if (!last) throw new Error("nobody listens");
  return last;
};
/** Whether it is supported, in words. */
const Page = () => String(useBrowserDictation().supported);
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function setup(options: UseBrowserDictationOptions = {}) {
  const calls = {
    onInterim: vi.fn<(words: string) => void>(),
    onFinal: vi.fn<(words: string) => void>(),
    onComplete: vi.fn<(words: string) => void>(),
  };
  const hook = renderHook(() => useBrowserDictation({ ...calls, ...options }), {
    wrapper: StrictMode,
  });
  return { ...hook, ...calls, now: () => hook.result.current };
}

/** Listens, a while after it was allowed to. */
function listening(options?: UseBrowserDictationOptions) {
  const hook = setup(options);
  act(() => hook.now().start());
  act(() => listener().allow());
  wait(1500);
  return hook;
}

beforeEach(() => {
  vi.useFakeTimers();
  listeners = [];
  ends = true;
  vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useBrowserDictation", () => {
  it("asks, listens, and hands over all the words at the end", () => {
    const { now, onInterim, onFinal, onComplete } = setup({ lang: "nl-NL" });
    expect(now()).toMatchObject({ supported: true, state: "idle", stream: null, pausedAt: null });
    act(() => now().start());
    expect(now().state).toBe("asking");
    expect(listener()).toMatchObject({ lang: "nl-NL", continuous: true, interimResults: true });
    act(() => listener().allow());
    expect(now()).toMatchObject({ state: "recording", startedAt: Date.now() });

    act(() => listener().say(["Water the", false]));
    expect(now()).toMatchObject({ transcript: "", interim: "Water the" });
    act(() => listener().say(["Water the plants", true], [" on", false]));
    expect(now()).toMatchObject({ transcript: "Water the plants", interim: "on" });
    act(() => listener().say(["Water the plants", true], [" on Friday", true]));
    expect(onFinal.mock.calls).toEqual([["Water the plants"], ["on Friday"]]);
    expect(onInterim.mock.calls).toEqual([["Water the"], ["on"], [""]]);
    expect(onComplete).not.toHaveBeenCalled();

    act(() => now().stop());
    expect(onComplete.mock.calls).toEqual([["Water the plants on Friday"]]);
    expect(now()).toMatchObject({ state: "idle", transcript: "", startedAt: null });
  });

  it("waits for the last words, and not forever", () => {
    ends = false;
    const { now, onComplete } = listening();
    act(() => listener().say(["Good", false]));
    act(() => now().stop());
    expect(now().state).toBe("transcribing");
    // Nothing begins while it ends.
    act(() => now().start());
    expect(listeners).toHaveLength(1);
    act(() => listener().say(["Good morning", false]));
    wait(3000);
    expect(onComplete.mock.calls).toEqual([["Good morning"]]);
    expect(listener().abort).toHaveBeenCalled();
    expect(now().state).toBe("idle");
  });

  it("goes on by itself where the browser ends after a sentence", () => {
    const { now, onComplete } = listening();
    act(() => listener().say(["One", true]));
    act(() => listener().end());
    expect(now().state).toBe("recording");
    wait(0);
    expect(listeners).toHaveLength(2);
    act(() => listener().say(["two", false]));
    wait(1500);
    act(() => listener().fail("no-speech"));
    wait(0);
    act(() => listener().say(["three", true]));
    act(() => now().stop());
    expect(onComplete.mock.calls).toEqual([["One two three"]]);
  });

  it("gives up when it ends at once each time", () => {
    const { now } = setup();
    act(() => now().start());
    for (let i = 0; i < 4; i++) {
      act(() => listener().end());
      wait(1000);
    }
    expect(now()).toMatchObject({ state: "error", error: "failed" });
    expect(listeners).toHaveLength(4);
  });

  it("throws the words away after cancel", () => {
    const { now, onFinal, onComplete } = listening();
    act(() => listener().say(["Never", false]));
    act(() => now().cancel());
    expect(now()).toMatchObject({ state: "idle", interim: "" });
    expect(listener().abort).toHaveBeenCalled();
    wait(5000);
    expect(listeners).toHaveLength(1);
    expect(onFinal).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it.each([
    ["not-allowed", "denied"],
    ["service-not-allowed", "denied"],
    ["audio-capture", "no-device"],
    ["language-not-supported", "unsupported"],
    ["network", "failed"],
  ])("says for %s that it is %s, and can be tried again", (error, reason) => {
    const { now } = setup();
    act(() => now().start());
    act(() => listener().fail(error));
    expect(now()).toMatchObject({ state: "error", error: reason });
    act(() => now().start());
    expect(now()).toMatchObject({ state: "asking", error: null });
    act(() => now().cancel());
    expect(now().state).toBe("idle");
  });

  it("hands over what it has when it fails halfway", () => {
    const { now, onComplete } = listening();
    act(() => listener().say(["Half a", true]));
    act(() => listener().fail("network"));
    expect(now()).toMatchObject({ state: "error", error: "failed" });
    expect(onComplete.mock.calls).toEqual([["Half a"]]);
  });

  it("says when it hears nothing, until it does", () => {
    const { now } = listening();
    expect(now().silent).toBe(false);
    wait(3500);
    expect(now().silent).toBe(true);
    act(() => listener().onsoundstart?.());
    expect(now().silent).toBe(false);
  });

  it("puts no space between words of a script that has none", () => {
    const { now, onComplete } = listening();
    act(() => listener().say(["今日は", true], ["晴れです", true], ["OK", true], [", bye", true]));
    act(() => now().stop());
    expect(onComplete.mock.calls).toEqual([["今日は晴れです OK, bye"]]);
  });

  it.each([
    [["Hola", "¿qué tal?"], "Hola ¿qué tal?"],
    [["Write to", "@ada", "& Bob"], "Write to @ada & Bob"],
    [["你好，", "世界"], "你好，世界"],
    [["مرحبا", "، كيف الحال"], "مرحبا، كيف الحال"],
  ])("joins %j", (pieces, whole) => {
    const { now, onComplete } = listening();
    act(() => listener().say(...pieces.map((piece): Words => [piece, true])));
    act(() => now().stop());
    expect(onComplete.mock.calls).toEqual([[whole]]);
  });

  it("says so where the browser can't, and doesn't throw", () => {
    vi.stubGlobal("webkitSpeechRecognition", undefined);
    const { now } = setup();
    expect(now().supported).toBe(false);
    act(() => now().start());
    expect(now()).toMatchObject({ state: "error", error: "unsupported" });
    expect(renderToString(<Page />)).toBe("false");
  });

  it("stops listening when the component goes", () => {
    const { unmount, onComplete } = listening();
    act(() => listener().say(["Left", true]));
    unmount();
    expect(listener().abort).toHaveBeenCalled();
    wait(5000);
    expect(listeners).toHaveLength(1);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
