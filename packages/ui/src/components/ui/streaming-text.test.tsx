import { act, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StreamingText, StreamingTextCaret, type StreamingTextProps } from "./streaming-text.js";

const root = () => document.querySelector<HTMLElement>("[data-slot=streaming-text]") as HTMLElement;
/** The element that the caret is drawn behind. */
const marked = () => [...document.querySelectorAll("[data-glowyx-caret]")];
const paragraphs = () => [...root().querySelectorAll("p")].map((p) => p.textContent);

/** As much of an engine as the tests need. It says when it draws. */
const drawn = vi.fn();
function Engine({ children }: { children: string }) {
  useEffect(() => {
    drawn(children);
  });
  if (children.startsWith("```")) {
    const [, ...lines] = children.split("\n");
    return (
      <pre>
        <code>{lines.slice(0, -1).join("\n")}</code>
      </pre>
    );
  }
  const [before, bold, after] = children.split("**");
  return (
    <p>
      {before}
      {bold && <strong>{bold}</strong>}
      {after}
    </p>
  );
}

/** Its function is another one at every render, as most people write it. */
function Answer(props: Omit<StreamingTextProps, "renderMarkdown">) {
  return (
    <StreamingText
      streaming
      smooth={false}
      {...props}
      renderMarkdown={(markdown) => <Engine>{markdown}</Engine>}
    />
  );
}

afterEach(() => {
  drawn.mockClear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("StreamingText", () => {
  it("draws plain text as paragraphs, with their line breaks", () => {
    render(<StreamingText text={"\nOne\ntwo\n\n \n\nThree\r\n\r\nFour\n\n"} />);
    expect(paragraphs()).toEqual(["One\ntwo", "Three", "Four"]);
  });

  it("shows marks and HTML as they are, without an engine", () => {
    render(<StreamingText text={'**Hi** <script>window.x = 1</script><img src="x">'} />);
    expect(root()).toHaveTextContent('**Hi** <script>window.x = 1</script><img src="x">');
    expect(root().querySelector("script, img, strong")).toBeNull();
  });

  it("draws a block once when it is done, and only the last one again", () => {
    const { rerender } = render(<Answer text={"One.\n\nTw"} />);
    drawn.mockClear();
    for (const text of [
      "One.\n\nTwo",
      "One.\n\nTwo.",
      "One.\n\nTwo.\n\nThr",
      "One.\n\nTwo.\n\nThree",
    ]) {
      rerender(<Answer text={text} />);
    }
    const calls = drawn.mock.calls.map(([text]) => String(text).trim());
    expect(calls).not.toContain("One.");
    expect(calls.filter((text) => text.startsWith("Three") || text === "Thr")).toHaveLength(2);
    // Once for the whole word, and once as it was done.
    expect(calls.filter((text) => text === "Two.").length).toBeLessThanOrEqual(2);
    drawn.mockClear();
    rerender(<Answer text={"One.\n\nTwo.\n\nThree"} />);
    expect(drawn).not.toHaveBeenCalled();
  });

  it("never gives the engine a mark that is still open", () => {
    const sample =
      "Take **two** cups of `flour`.\n\n```js\nconst a = 1;\n```\n\nThen *wait* a bit.";
    const { rerender } = render(<Answer text="" />);
    for (let end = 1; end <= sample.length; end++) {
      drawn.mockClear();
      rerender(<Answer text={sample.slice(0, end)} />);
      for (const [text] of drawn.mock.calls) {
        const outside = String(text).replace(/```[\s\S]*?```/g, "");
        expect(outside.split("**").length % 2, `"${text}"`).toBe(1);
        expect(outside.split("`").length % 2, `"${text}"`).toBe(1);
      }
    }
    expect(root()).toHaveTextContent("const a = 1;");
  });

  it("says of each block where it stands and whether it is done", () => {
    const renderMarkdown = vi.fn((markdown: string) => markdown);
    const { rerender } = render(
      <StreamingText streaming smooth={false} text={"One.\n\nTwo"} {...{ renderMarkdown }} />,
    );
    const last = () => renderMarkdown.mock.calls.map((call) => (call as unknown[])[1]).slice(-2);
    expect(last()).toEqual([
      { index: 0, settled: true },
      { index: 1, settled: false },
    ]);
    rerender(<StreamingText smooth={false} text={"One.\n\nTwo"} {...{ renderMarkdown }} />);
    expect(last().at(-1)).toEqual({ index: 1, settled: true });
  });

  it("hands over the whole text at once if it is told to", () => {
    const renderMarkdown = vi.fn((markdown: string) => markdown);
    render(<StreamingText split={false} text={"One.\n\nTwo"} renderMarkdown={renderMarkdown} />);
    expect(renderMarkdown).toHaveBeenCalledExactlyOnceWith("One.\n\nTwo", {
      index: 0,
      settled: true,
    });
  });

  it("puts the caret behind the last word, and leaves nothing of it at the end", async () => {
    const { rerender } = render(<Answer text={"One.\n\nTwo"} />);
    // It follows what the engine draws, before the browser paints it.
    const draw = async (text: string, streaming = true) => {
      rerender(<Answer streaming={streaming} text={text} />);
      await act(async () => {});
    };
    expect(marked().map((element) => element.textContent)).toEqual(["Two"]);
    // Behind the bold words and not in them, where it would be bold as well.
    await draw("One.\n\nTwo **thr");
    expect(marked().map((element) => element.localName)).toEqual(["p"]);
    // Never in code.
    await draw("One.\n\n```js\nconst");
    expect(marked()).toEqual([]);
    await draw("One.\n\n```js\nconst a;\n```\n\nThen");
    expect(marked().map((element) => element.textContent)).toEqual(["Then"]);
    await draw("One.\n\n```js\nconst a;\n```\n\nThen", false);
    expect(marked()).toEqual([]);
    expect(root()).not.toHaveAttribute("data-streaming");
  });

  it("shows the caret alone while there is no text yet, hidden from screen readers", () => {
    const { rerender } = render(<StreamingText streaming text="" />);
    const caret = document.querySelector("[data-slot=streaming-text-caret]");
    expect(caret).toHaveAttribute("aria-hidden", "true");
    rerender(<StreamingText streaming text="" caret={false} />);
    expect(root()).toBeEmptyDOMElement();
    rerender(<StreamingText text="" />);
    expect(root()).toBeEmptyDOMElement();
  });

  it("waits in a point of a list whose first word is still to come", async () => {
    const { container } = render(
      <StreamingText
        streaming
        text="- a"
        renderMarkdown={() => (
          <ul>
            <li>
              a
              <ul>
                <li data-testid="next" />
              </ul>
            </li>
          </ul>
        )}
      />,
    );
    await act(async () => {});
    expect(marked()).toEqual([screen.getByTestId("next")]);
    expect(container).toHaveTextContent("a");
  });

  it("keeps a selection in a paragraph that grows", () => {
    const { rerender } = render(<StreamingText streaming smooth={false} text="One two" />);
    const words = root().querySelector("p")?.firstChild as Text;
    getSelection()?.setBaseAndExtent(words, 0, words, 3);
    rerender(<StreamingText streaming smooth={false} text="One two three" />);
    rerender(<StreamingText streaming smooth={false} text={"One two three\n\nFour"} />);
    expect(paragraphs()).toEqual(["One two three", "Four"]);
    expect(String(getSelection())).toBe("One");
  });

  it("shows another text whole, also one that begins alike", () => {
    const { rerender } = render(<StreamingText streaming smooth={false} text="One" />);
    for (const text of ["One two", "One to three", "One", "Four", "Four five", "On"]) {
      rerender(<StreamingText streaming smooth={false} text={text} />);
      expect(paragraphs()).toEqual([text]);
    }
    // A translator puts elements of its own round the words.
    const p = root().querySelector("p") as HTMLElement;
    p.innerHTML = "<font><font>Auf</font></font>";
    rerender(<StreamingText streaming smooth={false} text="On time" />);
    expect(paragraphs()).toEqual(["On time"]);
  });

  it("lets each paragraph begin at the side of its language", () => {
    render(<StreamingText text={"One\n\nمرحبا"} />);
    for (const p of root().querySelectorAll("p")) expect(p).toHaveAttribute("dir", "auto");
  });

  it("follows an engine that draws later than we do", async () => {
    const { rerender } = render(<Answer text="One" />);
    const late = document.createElement("p");
    late.textContent = "Two, coloured at last";
    root().append(late);
    await act(async () => {});
    expect(marked()).toEqual([late]);
    late.remove();
    rerender(<Answer streaming={false} text="One" />);
    expect(marked()).toEqual([]);
  });

  it("paces what arrives in lumps, and shows it at once with reduced motion", () => {
    vi.useFakeTimers();
    const { rerender, unmount } = render(<StreamingText streaming text="One" />);
    rerender(<StreamingText streaming text="One, two, three, four" />);
    const first = root().textContent ?? "";
    expect(first.length).toBeLessThan("One, two, three, four".length);
    act(() => vi.advanceTimersByTime(1000));
    expect(root().textContent).toBe("One, two, three, four");
    unmount();

    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const still = render(<StreamingText streaming text="One" />);
    still.rerender(<StreamingText streaming text="One, two, three, four" />);
    expect(root().textContent).toBe("One, two, three, four");
  });

  it("draws a finished text whole on the server, and one that is still written with its caret", () => {
    const html = renderToString(<StreamingText text={"One.\n\nTwo."} />);
    expect(html).toContain("One.");
    expect(html).toContain("Two.");
    expect(html).not.toContain("data-glowyx-caret=");
    expect(renderToString(<StreamingText streaming text="One" />)).toContain("data-glowyx-caret=");
  });

  it("has the caret alone, for text that somebody draws himself", () => {
    render(<StreamingTextCaret variant="block" data-testid="caret" className="ms-2" />);
    expect(screen.getByTestId("caret")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("caret")).toHaveClass("ms-2");
  });
});
