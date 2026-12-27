import { DirectionProvider } from "@base-ui/react/direction-provider";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "./field.js";
import {
  useBrowserVoices,
  VoicePicker,
  VoicePickerContent,
  VoicePickerItem,
  type VoicePickerVoice,
} from "./voice-picker.js";

const voices: VoicePickerVoice[] = [
  { id: "aria", name: "Aria", lang: "en-GB", description: "Warm", sampleUrl: "/aria.mp3" },
  { id: "bruno", name: "Bruno", lang: "de-DE", tags: ["deep"], sampleUrl: "/bruno.mp3" },
  { id: "chika", name: "Chika", lang: "ja-JP", sampleUrl: "/chika.mp3" },
  { id: "dara", name: "Dara", lang: "en-IE", disabled: true },
];

/** The players that were made, which jsdom can't play. */
let players: (HTMLAudioElement & { playing: boolean })[];

beforeEach(() => {
  players = [];
  vi.stubGlobal("Audio", function player(src: string) {
    const made = document.createElement("audio") as (typeof players)[number];
    made.dataset.src = src;
    made.playing = false;
    made.play = async () => {
      made.playing = true;
      made.dispatchEvent(new Event("playing"));
    };
    made.pause = () => {
      made.playing = false;
    };
    players.push(made);
    return made;
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const sounding = () => players.filter((one) => one.playing).map((one) => one.dataset.src);
const hear = (name: string) => screen.getByRole("button", { name: `Hear ${name}` });

describe("VoicePicker", () => {
  it("plays a sample without choosing, and fetches none before the press", async () => {
    const change = vi.fn();
    render(<VoicePicker layout="grid" voices={voices} onValueChange={change} locale="en" />);
    expect(players).toHaveLength(0);
    await userEvent.click(hear("Aria"));
    expect(sounding()).toEqual(["/aria.mp3"]);
    expect(screen.getByRole("button", { name: "Stop Aria" })).toBeInTheDocument();
    expect(change).not.toHaveBeenCalled();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  });

  it("plays one at a time, and stops at its end, on a second press and on choosing", async () => {
    render(
      <>
        <VoicePicker layout="grid" voices={voices} locale="en" />
        <VoicePicker layout="grid" voices={[{ id: "z", name: "Zoe", sampleUrl: "/zoe.mp3" }]} />
      </>,
    );
    await userEvent.click(hear("Aria"));
    await userEvent.click(hear("Bruno"));
    expect(sounding()).toEqual(["/bruno.mp3"]);
    expect(hear("Aria")).toBeInTheDocument();
    // Another picker on the page counts too.
    await userEvent.click(hear("Zoe"));
    expect(sounding()).toEqual(["/zoe.mp3"]);
    act(() => {
      players.at(-1)?.dispatchEvent(new Event("ended"));
    });
    expect(hear("Zoe")).toBeInTheDocument();
    await userEvent.click(hear("Aria"));
    await userEvent.click(screen.getByRole("button", { name: "Stop Aria" }));
    expect(sounding()).toEqual([]);
    await userEvent.click(hear("Aria"));
    await userEvent.click(screen.getByRole("radio", { name: "Bruno" }));
    expect(sounding()).toEqual([]);
  });

  it("marks a voice whose sample can't be played, and leaves the rest", async () => {
    render(<VoicePicker layout="grid" voices={voices} locale="en" />);
    await userEvent.click(hear("Aria"));
    act(() => {
      players[0]?.dispatchEvent(new Event("error"));
    });
    expect(screen.getByRole("radio", { name: "Aria" })).toHaveAccessibleDescription(
      "Warm English (United Kingdom) The sample can’t be played",
    );
    expect(screen.getByText("The sample can’t be played")).toBeInTheDocument();
    await userEvent.click(hear("Bruno"));
    expect(sounding()).toEqual(["/bruno.mp3"]);
  });

  it("lets the app make the sample, and tells it to stop", async () => {
    const signals: AbortSignal[] = [];
    const own = [
      { id: "a", name: "Ada" },
      { id: "b", name: "Bo" },
    ];
    render(
      <VoicePicker
        layout="grid"
        voices={own}
        onSample={(voice, { signal }) => {
          signals.push(signal);
          if (voice.id === "b") throw new Error("no");
          return new Promise(() => {});
        }}
      />,
    );
    await userEvent.click(hear("Ada"));
    expect(signals[0]?.aborted).toBe(false);
    await userEvent.click(hear("Bo"));
    expect(signals[0]?.aborted).toBe(true);
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "Bo" })).toHaveAccessibleDescription(/can’t be/),
    );
  });

  it("opens from its trigger, closes with a choice, and goes silent with it", async () => {
    const change = vi.fn();
    render(<VoicePicker voices={voices} defaultValue="aria" onValueChange={change} locale="en" />);
    const trigger = screen.getByRole("combobox", { name: "Voice" });
    expect(trigger).toHaveTextContent("AriaEnglish (United Kingdom)");
    await userEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole("radio", { name: "Aria" })).toHaveFocus());
    // Tab leads to its own sample.
    await userEvent.tab();
    expect(hear("Aria")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(sounding()).toEqual(["/aria.mp3"]);
    await userEvent.keyboard("{ArrowDown}");
    expect(hear("Bruno")).toHaveFocus();
    expect(change).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("radio")).toBeNull());
    expect(sounding()).toEqual([]);

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("radio", { name: "Chika" }));
    expect(change).toHaveBeenLastCalledWith("chika", voices[2]);
    await waitFor(() => expect(screen.queryByRole("radio")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("stays open while the arrow keys choose", async () => {
    render(<VoicePicker voices={voices} defaultValue="aria" locale="en" />);
    await userEvent.click(screen.getByRole("combobox"));
    await waitFor(() => expect(screen.getByRole("radio", { name: "Aria" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Bruno" })).toBeChecked();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.queryByRole("radio")).toBeNull());
    expect(screen.getByRole("combobox")).toHaveTextContent("Bruno");
  });

  it("leaves the play button as it was once the sample is over", async () => {
    render(<VoicePicker layout="grid" voices={voices} locale="en" />);
    const level = () => hear("Aria").style.getPropertyValue("--glowyx-voice-picker-level");
    const button = hear("Aria");
    await userEvent.click(button);
    await waitFor(() =>
      expect(button.style.getPropertyValue("--glowyx-voice-picker-level")).not.toBe(""),
    );
    await userEvent.click(button);
    expect(level()).toBe("");
  });

  it("goes from sample to sample in the reading direction", async () => {
    render(
      <DirectionProvider direction="rtl">
        <VoicePicker layout="grid" voices={voices} locale="en" />
      </DirectionProvider>,
    );
    act(() => hear("Aria").focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(hear("Bruno")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(hear("Aria")).toHaveFocus();
  });

  it("needs no key from those who draw a voice themselves", () => {
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <VoicePicker layout="grid" voices={voices} locale="en">
        <VoicePickerContent>{(voice) => <VoicePickerItem voice={voice} />}</VoicePickerContent>
      </VoicePicker>,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(complain).not.toHaveBeenCalled();
    complain.mockRestore();
  });

  it("lets a form go once a required one is chosen, also while the search hides it", async () => {
    const form = (value: string | null) => (
      <form data-testid="form">
        <VoicePicker
          layout="grid"
          showSearch
          required
          name="voice"
          voices={voices}
          value={value}
          locale="en"
        />
      </form>
    );
    const { rerender } = render(form(null));
    const valid = () => (screen.getByTestId("form") as HTMLFormElement).checkValidity();
    expect(valid()).toBe(false);
    rerender(form("aria"));
    expect(valid()).toBe(true);
    await userEvent.type(screen.getByRole("searchbox"), "bruno");
    expect(screen.getAllByRole("radio")).toHaveLength(1);
    expect(valid()).toBe(true);
  });

  it("finds a voice by its language in the reader's words and in its own", async () => {
    render(<VoicePicker layout="grid" showSearch voices={voices} locale="en" />);
    const search = screen.getByRole("searchbox", { name: "Search voices" });
    const found = () => screen.queryAllByRole("radio").map((radio) => radio.textContent);
    for (const words of ["german", "Deutsch", "deep bru"]) {
      await userEvent.clear(search);
      await userEvent.type(search, words);
      expect(found(), words).toHaveLength(1);
      expect(found()[0]).toContain("Bruno");
    }
    await userEvent.clear(search);
    await userEvent.type(search, "xyz");
    expect(document.querySelector("[data-slot=voice-picker-empty]")).toHaveTextContent(
      "No voice matches.",
    );
    await userEvent.clear(search);
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Language" }), "English");
    expect(found()).toHaveLength(2);
  });

  it("shows a chosen voice that isn't here by its name", () => {
    const { rerender } = render(<VoicePicker voices={voices} value="aria" locale="en" />);
    rerender(<VoicePicker voices={voices.slice(1)} value="aria" locale="en" />);
    expect(screen.getByRole("combobox")).toHaveTextContent("Aria, not on this device");
    rerender(<VoicePicker voices={[]} loading value="aria" locale="en" />);
    expect(screen.getByRole("combobox")).toHaveTextContent(/Aria$/);
    rerender(<VoicePicker voices={voices} value="x-1" valueLabel="Old Tom" locale="en" />);
    expect(screen.getByRole("combobox")).toHaveTextContent("Old Tom, not on this device");
  });

  it("gives each voice an id of its own", () => {
    const { container } = render(<VoicePicker layout="grid" voices={voices} locale="en" />);
    const ids = [...container.querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("belongs to its Field and its form in both layouts", async () => {
    for (const layout of ["popup", "grid"] as const) {
      const { unmount } = render(
        <form data-testid="form">
          <Field>
            <FieldLabel>Who reads</FieldLabel>
            <VoicePicker layout={layout} voices={voices} name="voice" defaultValue="bruno" />
          </Field>
        </form>,
      );
      const form = screen.getByTestId("form") as HTMLFormElement;
      expect(new FormData(form).getAll("voice")).toEqual(["bruno"]);
      const role = layout === "popup" ? "combobox" : "radiogroup";
      expect(screen.getByRole(role, { name: "Who reads" })).toBeInTheDocument();
      if (layout === "grid") {
        await userEvent.click(screen.getByRole("radio", { name: "Aria" }));
        expect(new FormData(form).getAll("voice")).toEqual(["aria"]);
        await act(async () => {
          form.reset();
          await new Promise((done) => setTimeout(done, 5));
        });
        expect(screen.getByRole("radio", { name: "Bruno" })).toBeChecked();
      }
      unmount();
    }
  });

  it("doesn't change when disabled or read-only", async () => {
    const { rerender } = render(
      <VoicePicker layout="grid" voices={voices} defaultValue="aria" readOnly locale="en" />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Bruno" }));
    expect(screen.getByRole("radio", { name: "Aria" })).toBeChecked();
    // It can still be heard.
    await userEvent.click(hear("Bruno"));
    expect(sounding()).toEqual(["/bruno.mp3"]);
    rerender(<VoicePicker layout="popup" voices={voices} disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("renders on a server, and leaves a tag that is no language as it is", () => {
    const html = renderToString(
      <VoicePicker layout="grid" voices={[{ id: "q", name: "Q", lang: "not a tag" }]} />,
    );
    expect(html).toContain("not a tag");
  });
});

describe("useBrowserVoices", () => {
  const voice = (name: string, lang: string) => ({ voiceURI: `urn:${name}:${lang}`, name, lang });

  it("gives them once they have loaded, without those listed twice", () => {
    let list: ReturnType<typeof voice>[] = [];
    const synthesis = Object.assign(new EventTarget(), { getVoices: () => list, cancel: vi.fn() });
    vi.stubGlobal("speechSynthesis", synthesis);
    const { result, rerender } = renderHook(
      ({ lang }: { lang: string | undefined }) => useBrowserVoices({ lang }),
      { initialProps: { lang: undefined as string | undefined } },
    );
    expect(result.current).toMatchObject({ voices: [], pending: true });
    list = [voice("Anna", "de_DE"), voice("Anna", "de-DE"), voice("Sam", "en-US")];
    act(() => {
      synthesis.dispatchEvent(new Event("voiceschanged"));
    });
    expect(result.current.pending).toBe(false);
    expect(result.current.voices.map(({ name, lang }) => `${name} ${lang}`)).toEqual([
      "Anna de-DE",
      "Sam en-US",
    ]);
    rerender({ lang: "en" });
    expect(result.current.voices.map(({ name }) => name)).toEqual(["Sam"]);
  });

  it("has none where the browser doesn't speak", () => {
    const { result } = renderHook(() => useBrowserVoices());
    expect(result.current).toMatchObject({ voices: [], pending: false });
  });

  it("speaks until it is told to stop", async () => {
    const lines: { text: string; onend: () => void; onerror: (event: object) => void }[] = [];
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        constructor(readonly text: string) {}
      },
    );
    const synthesis = Object.assign(new EventTarget(), {
      getVoices: () => [voice("Sam", "en-US")],
      speak: (line: (typeof lines)[number]) => lines.push(line),
      cancel: () => lines.at(-1)?.onerror({ error: "canceled" }),
    });
    vi.stubGlobal("speechSynthesis", synthesis);
    const { result } = renderHook(() => useBrowserVoices());
    const control = new AbortController();
    const first = result.current.speak("Hello", "urn:Sam:en-US", { signal: control.signal });
    expect(lines.map(({ text }) => text)).toEqual(["Hello"]);
    control.abort();
    await expect(first).resolves.toBeUndefined();
    const second = result.current.speak("Again", "urn:Sam:en-US");
    lines[1]?.onerror({ error: "synthesis-failed" });
    await expect(second).rejects.toThrow("synthesis-failed");
  });
});
