import { act, cleanup, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseSpeechOptions, useSpeech } from "./use-speech.js";

interface FakeVoice {
  voiceURI: string;
  lang: string;
  name: string;
}

const voices: FakeVoice[] = [
  { voiceURI: "aria", lang: "en-GB", name: "Aria" },
  { voiceURI: "bruno", lang: "fr-FR", name: "Bruno" },
];

class FakeUtterance {
  text: string;
  lang = "";
  rate = 1;
  voice: FakeVoice | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onboundary: ((event: { name?: string; charIndex: number; charLength: number }) => void) | null =
    null;

  constructor(text: string) {
    this.text = text;
  }
}

/** What the browser has been asked to say, in order. */
const said: FakeUtterance[] = [];

class FakeSynthesis {
  paused = false;

  speak(utterance: FakeUtterance): void {
    said.push(utterance);
  }

  /** As the standard has it: what was paused stays paused. */
  cancel(): void {
    const now = said.shift();
    now?.onerror?.({ error: "canceled" });
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  getVoices(): FakeVoice[] {
    return voices;
  }
}

let synth: FakeSynthesis;

/** Puts the API of the browser in its place, or takes it away with undefined. */
function give(value: unknown): void {
  if (value === undefined) {
    Reflect.deleteProperty(window, "speechSynthesis");
    return;
  }
  Object.defineProperty(window, "speechSynthesis", {
    value,
    configurable: true,
    writable: true,
  });
}

/** The piece that is being said now. */
function current(): FakeUtterance {
  if (synth.paused) throw new Error("The browser is paused.");
  const utterance = said[0];
  if (!utterance) throw new Error("Nothing is being said.");
  return utterance;
}

/** The piece that is being said ends, and the next one is asked for. */
function endCurrent(): void {
  const utterance = said.shift();
  utterance?.onend?.();
}

function say(utterance: FakeUtterance, charIndex: number, charLength: number): void {
  utterance.onboundary?.({ name: "word", charIndex, charLength });
}

function start(initialProps: { options?: UseSpeechOptions } = {}) {
  return renderHook(({ options }: { options?: UseSpeechOptions }) => useSpeech(options), {
    initialProps,
    wrapper: StrictMode,
  });
}

function Server() {
  const speech = useSpeech();
  return <p>{speech.status}</p>;
}

beforeEach(() => {
  said.length = 0;
  synth = new FakeSynthesis();
  give(synth);
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: FakeUtterance,
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  cleanup();
  give(undefined);
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: undefined,
    configurable: true,
    writable: true,
  });
});

describe("useSpeech", () => {
  it("says nothing by itself", () => {
    const { result } = start();
    expect(result.current.status).toBe("idle");
    expect(result.current.word).toBeNull();
    expect(said).toHaveLength(0);
  });

  it("is idle on a server, and unavailable in a browser without the API", () => {
    expect(renderToString(<Server />)).toContain("idle");
    give(undefined);
    const { result } = start();
    expect(result.current.status).toBe("unavailable");
    act(() => result.current.speak("Hello there."));
    expect(result.current.status).toBe("unavailable");
    expect(said).toHaveLength(0);
  });

  it("does nothing for an empty text", () => {
    const { result } = start();
    act(() => result.current.speak("   "));
    expect(result.current.status).toBe("idle");
    expect(said).toHaveLength(0);
  });

  it("speaks a long text in pieces, one after the other", () => {
    const { result } = start();
    const text = "First sentence. ".repeat(20);
    const pieces: string[] = [];
    act(() => result.current.speak(text));
    expect(result.current.status).toBe("speaking");
    expect(said).toHaveLength(1);
    while (said.length > 0) {
      pieces.push(current().text);
      act(() => endCurrent());
    }
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.join("")).toBe(text);
    expect(result.current.status).toBe("idle");
  });

  it("cuts at the ends of sentences, and never past 200 characters", () => {
    const { result } = start();
    const text = "One two three. ".repeat(60);
    act(() => result.current.speak(text));
    const pieces: string[] = [];
    while (said.length > 0) {
      pieces.push(current().text);
      act(() => endCurrent());
    }
    expect(pieces.length).toBeGreaterThan(1);
    for (const piece of pieces) {
      expect(piece.length).toBeLessThanOrEqual(200);
      expect(piece.endsWith(". ")).toBe(true);
    }
    expect(pieces.join("")).toBe(text);
  });

  it("counts words in the whole text", () => {
    const { result } = start();
    const text = `${"x".repeat(190)}. ${"y".repeat(50)}.`;
    act(() => result.current.speak(text));
    expect(current().text).toBe(`${"x".repeat(190)}. `);
    act(() => say(current(), 10, 5));
    expect(result.current.word).toEqual({ start: 10, end: 15 });
    act(() => endCurrent());
    expect(current().text).toBe(`${"y".repeat(50)}.`);
    act(() => say(current(), 3, 4));
    expect(result.current.word).toEqual({ start: 195, end: 199 });
  });

  it("leaves word null for a voice that sends no boundary events", () => {
    const { result } = start();
    act(() => result.current.speak("Hello there."));
    act(() => current().onboundary?.({ name: "sentence", charIndex: 0, charLength: 11 }));
    expect(result.current.word).toBeNull();
    expect(result.current.status).toBe("speaking");
  });

  it("a second speak ends the first, and its late events change nothing", () => {
    const { result } = start();
    act(() => result.current.speak("First text."));
    const first = current();
    act(() => result.current.speak("Second text."));
    expect(said).toHaveLength(1);
    expect(current().text).toBe("Second text.");
    act(() => say(first, 0, 5));
    expect(result.current.word).toBeNull();
    act(() => endCurrent());
    expect(said).toHaveLength(0);
    expect(result.current.status).toBe("idle");
  });

  it("ends what another component says, and that one goes back to idle", () => {
    const other = renderHook(() => useSpeech());
    act(() => other.result.current.speak("Theirs."));
    expect(other.result.current.status).toBe("speaking");
    const mine = start();
    act(() => mine.result.current.speak("Mine."));
    expect(other.result.current.status).toBe("idle");
    expect(said).toHaveLength(1);
    expect(current().text).toBe("Mine.");
  });

  it("pauses, resumes and stops", () => {
    const { result } = start();
    act(() => result.current.speak("Hello there."));
    act(() => result.current.pause());
    expect(synth.paused).toBe(true);
    expect(result.current.status).toBe("paused");
    act(() => result.current.resume());
    expect(synth.paused).toBe(false);
    expect(result.current.status).toBe("speaking");
    act(() => result.current.stop());
    expect(result.current.status).toBe("idle");
    expect(result.current.word).toBeNull();
    expect(said).toHaveLength(0);
  });

  it("keeps the word through a pause", () => {
    const { result } = start();
    act(() => result.current.speak("Hello there."));
    act(() => say(current(), 6, 5));
    act(() => result.current.pause());
    expect(result.current.word).toEqual({ start: 6, end: 11 });
    act(() => result.current.resume());
    expect(result.current.word).toEqual({ start: 6, end: 11 });
  });

  it.each([
    ["ends", (one: FakeUtterance) => one.onend?.()],
    ["is interrupted", (one: FakeUtterance) => one.onerror?.({ error: "interrupted" })],
  ])("says the piece anew when Android's %s with the pause", (_, happen) => {
    const { result } = start();
    act(() => result.current.speak(`${"First. ".repeat(28)}Second.`));
    const first = current();
    act(() => result.current.pause());
    act(() => {
      said.shift();
      happen(first);
    });
    expect(result.current.status).toBe("paused");
    expect(said).toHaveLength(0);
    act(() => result.current.resume());
    expect(current().text).toBe(first.text);
    expect(result.current.status).toBe("speaking");
  });

  it("speaks again after a pause that was ended by stop or by another text", () => {
    const { result } = start();
    act(() => result.current.speak("One."));
    act(() => result.current.pause());
    act(() => result.current.stop());
    act(() => result.current.speak("Two."));
    // Throws if the browser is still paused, and would say nothing.
    expect(current().text).toBe("Two.");
    act(() => result.current.pause());
    act(() => result.current.speak("Three."));
    expect(current().text).toBe("Three.");
  });

  it("doesn't pause or stop what another component says", () => {
    const mine = start();
    act(() => mine.result.current.speak("Mine."));
    const other = renderHook(() => useSpeech());
    act(() => other.result.current.speak("Theirs."));
    act(() => mine.result.current.pause());
    act(() => mine.result.current.stop());
    expect(current().text).toBe("Theirs.");
  });

  it("cuts between two words where a sentence is too long, and never in a number", () => {
    const { result } = start();
    act(() => result.current.speak(`${"word ".repeat(45)}`));
    expect(current().text).toBe("word ".repeat(40));
    act(() => result.current.speak(`It costs 3.50 ${"x".repeat(190)} and more.`));
    expect(current().text).toBe("It costs 3.50 ");
  });

  it("finds the end of the word where the browser doesn't tell", () => {
    const { result } = start();
    act(() => result.current.speak("Hello there."));
    act(() => say(current(), 6, 0));
    expect(result.current.word).toEqual({ start: 6, end: 12 });
  });

  it("falls silent when somebody leaves the page", () => {
    const { result } = start();
    act(() => result.current.speak("Hello there."));
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(said).toHaveLength(0);
    expect(result.current.status).toBe("idle");
  });

  it("calls onEnd once at the end, and not after stop", () => {
    const onEnd = vi.fn();
    const { result } = start({ options: { onEnd } });
    const text = "One. ".repeat(50);
    act(() => result.current.speak(text));
    act(() => endCurrent());
    expect(onEnd).not.toHaveBeenCalled();
    act(() => endCurrent());
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("idle");

    act(() => result.current.speak(text));
    act(() => endCurrent());
    act(() => result.current.stop());
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("takes the voice and the lang of the last render, and sets the lang for Android", () => {
    const { result, rerender } = start({ options: { lang: "en-GB" } });
    act(() => result.current.speak("Hello there."));
    // The browser chooses the voice for a language.
    expect(current()).toMatchObject({ voice: null, lang: "en-GB" });
    expect(current().rate).toBe(1);

    rerender({ options: { voice: "bruno", rate: 1.5 } });
    act(() => result.current.speak("Bonjour."));
    expect(current().voice?.voiceURI).toBe("bruno");
    expect(current().lang).toBe("fr-FR");
    expect(current().rate).toBe(1.5);
  });

  it("keeps the same functions in every render, and uses the newest options", () => {
    const first = start({ options: { lang: "en-GB" } });
    const speak = first.result.current.speak;
    const pause = first.result.current.pause;
    const resume = first.result.current.resume;
    const stop = first.result.current.stop;
    first.rerender({ options: { voice: "bruno" } });
    expect(first.result.current.speak).toBe(speak);
    expect(first.result.current.pause).toBe(pause);
    expect(first.result.current.resume).toBe(resume);
    expect(first.result.current.stop).toBe(stop);
    act(() => speak("Bonjour."));
    expect(current().voice?.voiceURI).toBe("bruno");
  });

  it("is a failure only for an error that is not a cancel", () => {
    const { result } = start();
    act(() => result.current.speak("Hello there."));
    act(() => current().onerror?.({ error: "synthesis-failed" }));
    expect(result.current.status).toBe("failed");
    expect(result.current.word).toBeNull();
  });

  it("leaves nothing after unmount, not even when a piece ends late", () => {
    const onEnd = vi.fn();
    const { result, unmount } = start({ options: { onEnd } });
    act(() => result.current.speak("One. Two."));
    const first = current();
    const { speak } = result.current;
    unmount();
    expect(said).toHaveLength(0);
    act(() => endCurrent());
    act(() => say(first, 0, 3));
    expect(onEnd).not.toHaveBeenCalled();
    speak("Three.");
    expect(said).toHaveLength(0);
  });

  it("ends only what it says when it goes, and not what another component says", () => {
    const mine = start();
    act(() => mine.result.current.speak("Mine."));
    const other = renderHook(() => useSpeech());
    act(() => other.result.current.speak("Theirs."));
    expect(said).toHaveLength(1);
    expect(current().text).toBe("Theirs.");
    mine.unmount();
    expect(said).toHaveLength(1);
    expect(other.result.current.status).toBe("speaking");
  });
});
