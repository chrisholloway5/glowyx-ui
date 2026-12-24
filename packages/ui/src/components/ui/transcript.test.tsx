import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMediaStore, type MediaStore } from "../../hooks/use-media-state.js";
import { Transcript, TranscriptCue, type TranscriptProps, TranscriptSearch } from "./transcript.js";

const cues = [
  { id: "1", start: 0, end: 4, text: "Good morning\nfrom the harbour.", speaker: "Mara" },
  { id: "2", start: 4, end: 7, text: "Is the café", speaker: "Joren" },
  { id: "3", start: 6, end: 9, text: "open yet?", speaker: "Joren" },
  { id: "4", start: 65, end: 70, text: "Not before nine.", speaker: "Mara" },
];

const words = () => Array.from(document.querySelectorAll("[data-slot=transcript-words]"));
const present = () => words().flatMap((each) => (each.ariaCurrent ? [each.textContent] : []));
const lines = () => document.querySelectorAll("[data-slot=transcript-cue]");
const matches = () => Array.from(document.querySelectorAll("mark"), (each) => each.textContent);
const body = () => document.querySelector("[data-slot=transcript-body]") as HTMLElement;
const button = (name: string) => screen.getByRole("button", { name });
const field = () => screen.getByRole("textbox", { name: "Search the transcript" });

/** A player that stands where a test puts it. */
function player() {
  const store = createMediaStore();
  let state = store.getState();
  const listeners = new Set<() => void>();
  const seek = vi.fn();
  const play = vi.fn();
  return {
    seek,
    play,
    at(time: number) {
      state = { ...state, time, paused: false };
      act(() => {
        for (const listener of listeners) listener();
      });
    },
    store: {
      ...store,
      getState: () => state,
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      actions: { ...store.actions, seek, play },
    } satisfies MediaStore,
  };
}

/** jsdom lays nothing out: a box of 200px with 1,000px in it, and each line 40px below the last. */
function layOut() {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(200);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const cue = (this as HTMLElement).dataset.cue;
    return cue === undefined
      ? new DOMRect(0, 0, 300, 200)
      : new DOMRect(0, Number(cue) * 100, 300, 20);
  });
  const scrollTo = vi.fn();
  Object.defineProperty(HTMLElement.prototype, "scrollTo", { value: scrollTo, configurable: true });
  return scrollTo;
}

beforeEach(() => void vi.spyOn(window, "scrollTo").mockImplementation(() => {}));
afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
  getSelection()?.removeAllRanges();
});

const Text = (props: Partial<TranscriptProps>) => (
  <Transcript cues={cues} locale="en-US" {...props} />
);

describe("Transcript as a text", () => {
  it("has all its words in the server's HTML", () => {
    const html = renderToString(<Text store={createMediaStore()} grouping="paragraph" />);
    for (const text of ["Good morning from the harbour.", "Is the café", "open yet?", "Not before"])
      expect(html).toContain(text);
  });

  it("is a region with its name, and without a player has nothing to press", () => {
    render(<Text label="What was said" />);
    expect(screen.getByRole("region", { name: "What was said" })).toHaveTextContent("1:05");
    expect(screen.queryByRole("button")).toBeNull();
    expect(present()).toEqual([]);
  });

  it("says so when there are no cues", () => {
    render(<Text cues={[]} actions={<TranscriptSearch />} />);
    expect(screen.getByRole("region")).toHaveTextContent(
      "There is no transcript for this recording.",
    );
  });

  it("names a speaker where another one was before", () => {
    render(<Text headingLevel={3} />);
    const names = screen.getAllByRole("heading", { level: 3 });
    expect(names.map(({ textContent }) => textContent)).toEqual(["Mara", "Joren", "Mara"]);
  });

  it("joins the cues of a speaker, and sentences to a paragraph until a pause", () => {
    const { rerender } = render(<Text />);
    expect(lines()).toHaveLength(4);
    rerender(<Text grouping="speaker" />);
    expect(lines()).toHaveLength(3);
    expect(lines()[1]).toHaveTextContent("Is the café open yet?");
    const plain = cues.map(({ speaker: _, ...cue }) => cue);
    rerender(<Text grouping="paragraph" cues={plain} />);
    expect(lines()).toHaveLength(2);
  });

  it("puts no space between the lines of a language that has none", () => {
    render(
      <Text
        grouping="paragraph"
        cues={[
          { id: "1", start: 0, end: 2, text: "港の\n朝は" },
          { id: "2", start: 2, end: 4, text: "静かです。" },
        ]}
      />,
    );
    expect(lines()[0]?.querySelector("p")?.textContent).toBe("港の朝は静かです。");
  });

  it("takes an arrangement of your own", () => {
    render(
      <Text>
        <h3>Morning</h3>
        {cues.slice(0, 2).map((cue) => (
          <TranscriptCue key={cue.id} cue={cue} showSpeaker={false} />
        ))}
      </Text>,
    );
    expect(lines()).toHaveLength(2);
    expect(screen.queryByText("Mara")).toBeNull();
  });
});

describe("Transcript with a player", () => {
  it("marks what is being said, two at once, and nothing in a pause", () => {
    const { store, at } = player();
    render(<Text store={store} />);
    expect(present()).toEqual([]);
    at(1);
    expect(present()).toEqual(["Good morning from the harbour."]);
    at(6.5);
    expect(present()).toEqual(["Is the café", "open yet?"]);
    at(30);
    expect(present()).toEqual([]);
  });

  it("renders only the lines that change", () => {
    const { store, at } = player();
    const drawn: string[] = [];
    render(
      <Text
        store={store}
        renderCue={(cue, { current, text }) => {
          drawn.push(cue.id);
          return current ? <b>{text}</b> : text;
        }}
      />,
    );
    at(1);
    drawn.length = 0;
    at(2);
    expect(drawn).toEqual([]);
    at(5);
    expect([...new Set(drawn)].sort()).toEqual(["1", "2"]);
    expect(document.querySelector("b")).toHaveTextContent("Is the café");
  });

  it("renders nothing again for a list that is written in the render", () => {
    const drawn: string[] = [];
    const renderCue: TranscriptProps["renderCue"] = (cue, { text }) => {
      drawn.push(cue.id);
      return text;
    };
    const copy = () => cues.map((cue) => ({ ...cue }));
    const { rerender } = render(<Text cues={copy()} value={1} renderCue={renderCue} />);
    drawn.length = 0;
    rerender(<Text cues={copy()} value={2} renderCue={renderCue} />);
    expect(drawn).toEqual([]);
    const other = copy().map((cue) => (cue.id === "4" ? { ...cue, text: "At ten." } : cue));
    rerender(<Text cues={other} value={2} renderCue={renderCue} />);
    expect(words()[3]).toHaveTextContent("At ten.");
  });

  it("goes to a line by its time and by its words, and leaves it paused", () => {
    const { store, seek, play } = player();
    render(<Text store={store} />);
    fireEvent.click(button("Go to 1 minute 5 seconds, 1:05"));
    expect(seek).toHaveBeenLastCalledWith(65);
    fireEvent.click(words()[1] as Element);
    expect(seek).toHaveBeenLastCalledWith(4);
    expect(play).not.toHaveBeenCalled();
  });

  it("does nothing at the end of a selection, or for a link in a line", () => {
    const onSeek = vi.fn();
    render(<Text onSeek={onSeek} renderCue={(_, { text }) => <a href="#x">{text}</a>} />);
    fireEvent.click(document.querySelector("[data-slot=transcript-words] a") as Element);
    expect(onSeek).not.toHaveBeenCalled();
    getSelection()?.selectAllChildren(words()[0] as Element);
    fireEvent.click(words()[0] as Element);
    expect(onSeek).not.toHaveBeenCalled();
  });

  it("follows another player by its value", () => {
    const onSeek = vi.fn();
    const { rerender } = render(<Text value={1} onSeek={onSeek} />);
    expect(present()).toEqual(["Good morning from the harbour."]);
    rerender(<Text value={66} onSeek={onSeek} showTimes={false} />);
    expect(present()).toEqual(["Not before nine."]);
    // The times aren't seen, but the keyboard still finds them.
    fireEvent.click(button("Go to 4 seconds, 0:04"));
    expect(onSeek).toHaveBeenCalledWith(4);
  });
});

describe("following", () => {
  it("scrolls its own box and never the page", () => {
    const scrollTo = layOut();
    const intoView = vi.fn();
    Object.assign(Element.prototype, { scrollIntoView: intoView });
    const { store, at } = player();
    render(<Text store={store} />);
    at(1);
    scrollTo.mockClear();
    at(66);
    expect(scrollTo.mock.contexts).toEqual([body()]);
    // 300px down, brought to 30% of the box.
    expect(scrollTo).toHaveBeenCalledWith({ top: 240, behavior: "smooth" });
    expect(intoView).not.toHaveBeenCalled();
    expect(window.scrollTo).not.toHaveBeenCalled();
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it.each([
    ["a wheel", () => fireEvent.wheel(body())],
    ["a finger", () => fireEvent.touchMove(body())],
    ["a key", () => fireEvent.keyDown(button("Go to 4 seconds, 0:04"), { key: "PageDown" })],
    ["Space in the box", () => fireEvent.keyDown(body(), { key: " " })],
    ["the scrollbar", () => fireEvent.pointerDown(body())],
    [
      "a selection",
      () => {
        getSelection()?.selectAllChildren(words()[0] as Element);
        fireEvent(document, new Event("selectionchange"));
      },
    ],
  ])("stops at %s, and a button starts it again", (_, takeOver) => {
    const scrollTo = layOut();
    const { store, at } = player();
    render(<Text store={store} />);
    at(1);
    expect(screen.queryByRole("button", { name: "Back to now" })).toBeNull();
    takeOver();
    scrollTo.mockClear();
    at(66);
    expect(scrollTo).not.toHaveBeenCalled();
    const back = button("Back to now");
    back.focus();
    fireEvent.click(back);
    expect(scrollTo).toHaveBeenCalled();
    expect(back).not.toBeInTheDocument();
    // The focus isn't lost with it.
    expect(screen.getByRole("region")).toHaveFocus();
  });

  it("goes on after a jump, and never begins with follow={false}", () => {
    const scrollTo = layOut();
    const { store, at } = player();
    const { rerender } = render(<Text store={store} />);
    at(1);
    fireEvent.wheel(body());
    fireEvent.click(button("Go to 1 minute 5 seconds, 1:05"));
    expect(screen.queryByRole("button", { name: "Back to now" })).toBeNull();
    rerender(<Text store={store} follow={false} />);
    scrollTo.mockClear();
    at(66);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("TranscriptSearch", () => {
  const type = (value: string) => fireEvent.change(field(), { target: { value } });
  const count = () => document.querySelector("[data-slot=transcript-count]");

  it("finds a phrase without its accents, over the end of a caption", () => {
    render(<Text actions={<TranscriptSearch />} />);
    type("CAFE open");
    expect(matches()).toEqual(["café", "open"]);
    expect(count()).toHaveTextContent("1 of 1");
  });

  it("goes through the matches, round at both ends", () => {
    render(<Text actions={<TranscriptSearch />} />);
    type("or");
    expect(matches()).toEqual(["or", "or"]);
    const current = () =>
      Array.from(document.querySelectorAll("mark"), (each) => "current" in each.dataset);
    expect(current()).toEqual([true, false]);
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(current()).toEqual([false, true]);
    expect(count()).toHaveTextContent("2 of 2");
    fireEvent.click(button("Next match"));
    expect(count()).toHaveTextContent("1 of 2");
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    expect(count()).toHaveTextContent("2 of 2");
  });

  it("doesn't say that there is nothing before it has looked", () => {
    const html = renderToString(<Text actions={<TranscriptSearch defaultValue="nine" />} />);
    expect(html).toContain('value="nine"');
    expect(html).not.toContain("No matches");
  });

  it("leads back to the only match, too", () => {
    const scrollTo = layOut();
    render(<Text actions={<TranscriptSearch />} />);
    type("nine");
    expect(count()).toHaveTextContent("1 of 1");
    scrollTo.mockClear();
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(scrollTo).toHaveBeenCalled();
  });

  it("says when there is nothing, aloud too, and clears", async () => {
    vi.useFakeTimers();
    try {
      render(<Text actions={<TranscriptSearch />} />);
      type("lighthouse");
      expect(count()).toHaveTextContent("No matches");
      act(() => void vi.advanceTimersByTime(600));
      expect(screen.getByRole("status")).toHaveTextContent("No matches");
      fireEvent.keyDown(field(), { key: "Escape" });
      expect(field()).toHaveValue("");
      type("nine");
      fireEvent.click(button("Clear the search"));
      expect(field()).toHaveValue("");
      expect(field()).toHaveFocus();
      expect(matches()).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("can be held by its owner, and begin with a word", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Text actions={<TranscriptSearch defaultValue="nine" />} />);
    expect(matches()).toEqual(["nine"]);
    rerender(
      <Text actions={<TranscriptSearch key="held" value="yet" onValueChange={onValueChange} />} />,
    );
    expect(matches()).toEqual(["yet"]);
    type("yeti");
    expect(onValueChange).toHaveBeenCalledWith("yeti");
    expect(matches()).toEqual(["yet"]);
  });
});
