import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, Suspense, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { FootnoteList, FootnoteRef, Footnotes, type FootnotesProps } from "./footnotes.js";

const mark = (name: string) => screen.getByRole("doc-noteref", { name });
const marks = () => screen.getAllByRole("doc-noteref").map((link) => link.textContent);
const list = (name = "Notes") => screen.getByRole("doc-endnotes", { name });
const items = () => within(list()).getAllByRole("listitem");

function Lamp(props: Partial<FootnotesProps>) {
  return (
    <Footnotes idPrefix="lamp" {...props}>
      <p>
        It burned oil
        <FootnoteRef id="oil">Nine litres in a night.</FootnoteRef> and was seen from afar.
        <FootnoteRef id="far">Twelve miles.</FootnoteRef>
      </p>
      <p>
        The oil
        <FootnoteRef id="oil" /> came by boat.
      </p>
      <FootnoteList />
    </Footnotes>
  );
}

function Growing() {
  const [count, setCount] = useState(0);
  return (
    <Footnotes>
      <button type="button" onClick={() => setCount(count + 1)}>
        Next
      </button>
      <p>
        One
        <FootnoteRef id="one">First.</FootnoteRef>
      </p>
      {count === 1 && (
        <p>
          Between
          <FootnoteRef id="between">In between.</FootnoteRef>
        </p>
      )}
      <p>
        Two
        <FootnoteRef id="two">Second.</FootnoteRef>
      </p>
      <FootnoteList />
    </Footnotes>
  );
}

const Many = ({ marks, count }: { marks: "letters" | "symbols"; count: number }) => (
  <Footnotes marks={marks}>
    {Array.from({ length: count }, (_, i) => String(i)).map((id) => (
      <FootnoteRef key={id} id={id}>
        Note
      </FootnoteRef>
    ))}
  </Footnotes>
);

const Lost = () => (
  <Footnotes>
    <p>
      Here
      <FootnoteRef id="lost" /> and here
      <FootnoteRef id="found">Found.</FootnoteRef>
    </p>
  </Footnotes>
);

const drawn = vi.fn();
function Word({ id }: { id: string }) {
  drawn(id);
  return <span>{id}</span>;
}

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

it("numbers the notes and lists them once, with a way back to every place", async () => {
  const { container } = render(<Lamp />);
  expect(marks()).toEqual(["1", "2", "1"]);
  expect(items()).toHaveLength(2);
  expect(items()[0]).toHaveTextContent("Nine litres in a night.");
  const back = within(items()[0] as HTMLElement).getAllByRole("doc-backlink");
  expect(back.map((link) => link.getAttribute("aria-label"))).toEqual([
    "Back to reference 1, place 1",
    "Back to reference 1, place 2",
  ]);
  expect(back.map((link) => link.textContent)).toEqual(["a", "b"]);
  expect(within(items()[1] as HTMLElement).getByRole("doc-backlink")).toHaveAccessibleName(
    "Back to reference 2",
  );
  await expectNoA11yViolations(container);
});

it("links lead to something", () => {
  render(<Lamp />);
  for (const link of [
    ...screen.getAllByRole("doc-noteref"),
    ...screen.getAllByRole("doc-backlink"),
  ]) {
    const id = decodeURIComponent(link.getAttribute("href")?.slice(1) ?? "");
    expect(document.getElementById(id)).not.toBeNull();
  }
  expect(items()[0]).toHaveAttribute("id", "lamp-oil");
  expect(mark("Note 2")).toHaveAttribute("id", "lamp-far-ref");
});

it("counts anew when a note is put in between, and when one goes", () => {
  const warn = vi.spyOn(console, "warn");
  render(<Growing />);
  const texts = () =>
    items().map((item) => item.querySelector("[data-slot=footnote-text]")?.textContent?.trim());
  expect(texts()).toEqual(["First.", "Second."]);
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(marks()).toEqual(["1", "2", "3"]);
  expect(texts()).toEqual(["First.", "In between.", "Second."]);
  expect(mark("Note 3").closest("p")).toHaveTextContent("Two");
  // It has been written, though it was counted only after its first render.
  expect(warn).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(texts()).toEqual(["First.", "Second."]);
});

it("takes the notes as data, and lists those that the text asks for", () => {
  render(
    <Footnotes
      notes={[
        { id: "b", content: "Bees" },
        { id: "never", content: "Nobody asks" },
        { id: "a", content: <em>Ants</em> },
      ]}
    >
      <p>
        One
        <FootnoteRef id="a" /> and two
        <FootnoteRef id="b" />
      </p>
      <FootnoteList />
    </Footnotes>,
  );
  expect(items().map((item) => item.textContent?.trim())).toEqual(["1.Ants", "2.Bees"]);
});

describe("marks", () => {
  it("are letters, and go on after z", () => {
    render(<Many marks="letters" count={28} />);
    expect(marks().slice(0, 3)).toEqual(["a", "b", "c"]);
    expect(marks().slice(-3)).toEqual(["z", "aa", "ab"]);
  });
  it("are signs, twice each after the sixth, and are called by their number", () => {
    render(<Many marks="symbols" count={8} />);
    expect(marks()).toEqual(["*", "†", "‡", "§", "‖", "¶", "**", "††"]);
    expect(mark("Note 2")).toHaveTextContent("†");
  });
});

describe("a note that nobody has written", () => {
  it("is a question mark while one builds, and takes no number", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Lost />);
    expect(screen.getByText(/^\u2060\?$/)).toBeInTheDocument();
    expect(marks()).toEqual(["1"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('the note "lost"'));
  });
  it("is nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn");
    expect(renderToStaticMarkup(<Lost />)).not.toContain("?");
    render(<Lost />);
    expect(marks()).toEqual(["1"]);
    expect(warn).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});

describe("a press on a mark", () => {
  it("shows the note there, and closes it again", async () => {
    const user = userEvent.setup();
    render(<Lamp />);
    expect(mark("Note 2")).toHaveAttribute("aria-expanded", "false");
    expect(mark("Note 2")).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(mark("Note 2"));
    const note = await screen.findByRole("dialog", { name: "Note 2" });
    expect(note).toHaveTextContent("Twelve miles.");
    expect(mark("Note 2")).toHaveAttribute("aria-expanded", "true");
    expect(mark("Note 2")).toHaveAttribute("aria-controls", note.id);
    expect(location.hash).toBe("");
    await user.click(mark("Note 2"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mark("Note 2")).toHaveAttribute("aria-expanded", "false");
  });

  it("gives the note the focus, and Escape gives it back", async () => {
    const user = userEvent.setup();
    render(<Lamp />);
    act(() => mark("Note 2").focus());
    await user.keyboard("{Enter}");
    const note = await screen.findByRole("dialog", { name: "Note 2" });
    await waitFor(() => expect(note).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(mark("Note 2")).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("leaves a press with a key held down to the browser", () => {
    render(<Lamp />);
    const link = mark("Note 2");
    const left = vi.fn((event: Event) => {
      expect(event.defaultPrevented).toBe(false);
      event.preventDefault();
    });
    document.addEventListener("click", left);
    fireEvent.click(link, { ctrlKey: true });
    fireEvent.click(link, { metaKey: true });
    document.removeEventListener("click", left);
    expect(left).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does nothing more when the app has taken it", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <Footnotes>
        <FootnoteRef id="a" onClick={onClick}>
          Ants
        </FootnoteRef>
      </Footnotes>,
    );
    await user.click(mark("Note 1"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers the list where there is one, which then has the focus", async () => {
    const user = userEvent.setup();
    recordAnimate();
    render(<Lamp />);
    await user.click(mark("Note 2"));
    const note = await screen.findByRole("dialog");
    await user.click(within(note).getByRole("link", { name: "All notes" }));
    await waitFor(() => expect(items()[1]).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(items()[1]).toHaveFocus();
    expect(location.hash).toBe("#lamp-far");
  });

  it("gives the focus back also when one has been to the list before", async () => {
    const user = userEvent.setup();
    recordAnimate();
    render(<Lamp />);
    await user.click(mark("Note 2"));
    await user.click(await screen.findByRole("link", { name: "All notes" }));
    await waitFor(() => expect(items()[1]).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(mark("Note 2"));
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(mark("Note 2")).toHaveFocus());
  });

  it("offers a list that has come since the last time", async () => {
    const user = userEvent.setup();
    const text = (list?: ReactNode) => (
      <Footnotes>
        <FootnoteRef id="a">Ants</FootnoteRef>
        {list}
      </Footnotes>
    );
    const { rerender } = render(text());
    await user.click(mark("Note 1"));
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    rerender(text(<FootnoteList />));
    await user.click(mark("Note 1"));
    expect(await screen.findByRole("link", { name: "All notes" })).toBeInTheDocument();
  });

  it("has no link to a list that isn't there", async () => {
    const user = userEvent.setup();
    render(
      <Footnotes>
        <FootnoteRef id="a">Ants</FootnoteRef>
      </Footnotes>,
    );
    await user.click(mark("Note 1"));
    expect(within(await screen.findByRole("dialog")).queryByRole("link")).toBeNull();
  });
});

describe("a jump", () => {
  it("goes to the list without a preview, lights the note up and leads back", async () => {
    const user = userEvent.setup();
    const animations = recordAnimate();
    render(<Lamp preview="none" />);
    expect(mark("Note 2")).not.toHaveAttribute("aria-expanded");
    await user.click(mark("Note 2"));
    await waitFor(() => expect(items()[1]).toHaveFocus());
    expect(location.hash).toBe("#lamp-far");
    expect(animations.at(-1)?.target).toBe(items()[1]);
    await user.click(screen.getByRole("doc-backlink", { name: "Back to reference 1, place 2" }));
    await waitFor(() => expect(screen.getAllByRole("doc-noteref")[2]).toHaveFocus());
  });

  it("moves nothing with reduced motion", async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    const animations = recordAnimate();
    render(<Lamp preview="none" />);
    await user.click(mark("Note 2"));
    await waitFor(() => expect(items()[1]).toHaveFocus());
    expect(animations).toHaveLength(0);
    setReducedMotion(false);
  });
});

describe("the list", () => {
  it("is all in a server's HTML", () => {
    const html = renderToString(<Lamp />);
    expect(html).toContain("Nine litres in a night.");
    expect(html).toContain('id="lamp-oil"');
    expect(html).toMatch(
      /href="#lamp-far"[^>]*role="doc-noteref"|role="doc-noteref"[^>]*href="#lamp-far"/,
    );
  });

  it("is taken over from a server without a word, in a part that wakes up later too", async () => {
    const text = (
      <Suspense>
        <Lamp />
      </Suspense>
    );
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(text);
    const before = box.innerHTML;
    const wrong = vi.fn();
    const error = vi.spyOn(console, "error");
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(box, text, { onRecoverableError: wrong });
    });
    await waitFor(() => expect(list()).toBeInTheDocument());
    expect(box.innerHTML).toBe(before);
    expect(wrong).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    act(() => root?.unmount());
    box.remove();
  });

  it("isn't there without notes", () => {
    const { container } = render(
      <Footnotes>
        <p>Nothing to say.</p>
        <FootnoteList />
      </Footnotes>,
    );
    expect(container.innerHTML).toBe("<p>Nothing to say.</p>");
  });

  it("takes another title, level, name and ways back", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <Footnotes>
        <FootnoteRef id="a">Ameisen</FootnoteRef>
        <FootnoteList
          ref={ref}
          title="Anmerkungen"
          headingLevel={4}
          className="mt-8"
          backLabel={(note) => `Zurück zu ${note}`}
        />
      </Footnotes>,
    );
    expect(ref.current).toBe(list("Anmerkungen"));
    expect(ref.current).toHaveClass("mt-8");
    expect(screen.getByRole("heading", { level: 4, name: "Anmerkungen" })).toBeInTheDocument();
    expect(screen.getByRole("doc-backlink", { name: "Zurück zu 1" })).toBeInTheDocument();
    rerender(
      <Footnotes>
        <FootnoteRef id="a">Ameisen</FootnoteRef>
        <FootnoteList title={null} aria-label="Bedingungen" />
      </Footnotes>,
    );
    expect(list("Bedingungen")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).toBeNull();
  });
});

it("one text in a page doesn't count the other's", () => {
  render(
    <>
      <Footnotes>
        <FootnoteRef id="a">Ants</FootnoteRef>
      </Footnotes>
      <Footnotes>
        <FootnoteRef id="a">Apples</FootnoteRef>
        <FootnoteList />
      </Footnotes>
    </>,
  );
  expect(marks()).toEqual(["1", "1"]);
  expect(items()[0]).toHaveTextContent("Apples");
  const [first, second] = screen.getAllByRole("doc-noteref");
  expect(first?.getAttribute("href")).not.toBe(second?.getAttribute("href"));
});

it("hands the ref, a class and what else it gets to the link", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Footnotes>
      <FootnoteRef id="a" ref={ref} className="font-bold" data-testid="mark">
        Ants
      </FootnoteRef>
    </Footnotes>,
  );
  expect(ref.current).toBe(mark("Note 1"));
  expect(ref.current).toHaveClass("font-bold");
  expect(ref.current).toHaveAttribute("data-testid", "mark");
});

it("says what is missing around it", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<FootnoteRef id="a" />)).toThrow("FootnoteRef needs a <Footnotes>");
  expect(() => render(<FootnoteList />)).toThrow("FootnoteList needs a <Footnotes>");
});

it("opening one of many draws only that one again", async () => {
  render(
    <Footnotes>
      {Array.from({ length: 300 }, (_, i) => `n${i}`).map((id) => (
        <FootnoteRef key={id} id={id}>
          <Word id={id} />
        </FootnoteRef>
      ))}
      <FootnoteList />
    </Footnotes>,
  );
  drawn.mockClear();
  fireEvent.click(mark("Note 7"));
  await screen.findByRole("dialog");
  expect(new Set(drawn.mock.calls.flat())).toEqual(new Set(["n6"]));
});

it("costs a server four times the work for four times as many, and not sixteen times", () => {
  /** All that is written into a Map while a page with so many notes is made. */
  const work = (count: number) => {
    const set = vi.spyOn(Map.prototype, "set");
    renderToString(
      <Footnotes>
        {Array.from({ length: count }, (_, i) => `n${i}`).map((id) => (
          <FootnoteRef key={id} id={id}>
            Words
          </FootnoteRef>
        ))}
        <FootnoteList />
      </Footnotes>,
    );
    const calls = set.mock.calls.length;
    set.mockRestore();
    return calls;
  };
  expect(work(400)).toBeLessThan(5 * work(100));
});

it("gives a server's list the numbers of the page, wherever the words of a note stand", () => {
  // A capital brings the words with it.
  for (const order of ["aBA", "abAcB", "AabB", "abcCBA", "aBcaA", "abab", "xAyBz"]) {
    const text = (
      <Footnotes idPrefix="n">
        {[...order].map((letter, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: nothing here moves
          <FootnoteRef key={i} id={letter.toLowerCase()}>
            {letter < "a" ? `Words of ${letter}` : undefined}
          </FootnoteRef>
        ))}
        <FootnoteList />
      </Footnotes>
    );
    const read = (from: ParentNode) =>
      [...from.querySelectorAll("[data-slot=footnote-item]")].map(
        (item) =>
          `${item.textContent} ${[...item.querySelectorAll("a")].map((link) => link.hash).join(" ")}`,
      );
    const box = document.createElement("div");
    box.innerHTML = renderToString(text);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container, unmount } = render(text);
    expect(read(box), order).toEqual(read(container));
    unmount();
  }
});
