import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type UseDocumentTitleOptions, useDocumentTitle } from "./use-document-title.js";

interface Props extends UseDocumentTitleOptions {
  title: Parameters<typeof useDocumentTitle>[0];
}

function Title({ title, ...options }: Props) {
  useDocumentTitle(title, options);
  return null;
}

const count = (unread: number) => (title: string) => (unread ? `(${unread}) ${title}` : title);
/** Lets the observer hear of what was written. */
const heard = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  document.head.innerHTML = "<title>Inbox</title>";
});

describe("useDocumentTitle", () => {
  it("replaces the title with a string and gives it back", () => {
    const { rerender, unmount } = render(<Title title="04:59 Tea" />);
    expect(document.title).toBe("04:59 Tea");
    rerender(<Title title="04:58 Tea" />);
    expect(document.title).toBe("04:58 Tea");
    unmount();
    expect(document.title).toBe("Inbox");
  });

  it("lays a function over the present title, once, also in StrictMode", () => {
    const { rerender, unmount } = render(<Title title={count(3)} />, { wrapper: StrictMode });
    expect(document.title).toBe("(3) Inbox");
    rerender(<Title title={count(4)} />);
    expect(document.title).toBe("(4) Inbox");
    rerender(<Title title={count(0)} />);
    expect(document.title).toBe("Inbox");
    unmount();
    expect(document.title).toBe("Inbox");
  });

  it("lays every function over the last string, in the order they came", () => {
    render([
      <Title key="a" title={count(3)} />,
      <Title key="b" title="Call" />,
      <Title key="c" title={(title) => `* ${title}`} />,
      <Title key="d" title="Call from Ada" />,
    ]);
    expect(document.title).toBe("* (3) Call from Ada");
  });

  it("leaves the first title when two end in either order", () => {
    for (const last of ["a", "b"]) {
      const titles = { a: count(3), b: "Call" };
      const { rerender } = render([
        <Title key="a" title={titles.a} />,
        <Title key="b" title={titles.b} />,
      ]);
      expect(document.title).toBe("(3) Call");
      rerender([<Title key={last} title={titles[last as "a" | "b"]} />]);
      expect(document.title).toBe(last === "a" ? "(3) Inbox" : "Call");
      rerender([]);
      expect(document.title).toBe("Inbox");
    }
  });

  it("takes a title that a router writes as the new ground", async () => {
    const { unmount } = render(<Title title={count(3)} />);
    document.title = "Settings";
    await heard();
    expect(document.title).toBe("(3) Settings");
    // As React does with a <title>: a new element before the old one, which then goes.
    const old = document.querySelector("title");
    const next = document.createElement("title");
    next.textContent = "Profile";
    document.head.prepend(next);
    old?.remove();
    await heard();
    expect(document.title).toBe("(3) Profile");
    unmount();
    expect(document.title).toBe("Profile");
  });

  it("doesn't count twice when somebody puts our own title back", async () => {
    const { unmount } = render(<Title title={count(3)} />);
    document.title = "Receipt 12";
    await heard();
    document.title = "(3) Inbox";
    await heard();
    expect(document.title).toBe("(3) Inbox");
    unmount();
    expect(document.title).toBe("Inbox");
  });

  it("gives in to a script that insists on its own title, or the page would hang", async () => {
    render(<Title title={count(3)} />);
    let answers = 0;
    // As a second copy of this hook would do it.
    const other = new MutationObserver(() => {
      if (answers < 200 && !document.title.startsWith("*")) {
        answers++;
        document.title = `* ${document.title}`;
      }
    });
    other.observe(document.head, { childList: true, subtree: true, characterData: true });
    document.title = "Settings";
    await heard();
    expect(answers).toBeGreaterThan(0);
    expect(answers).toBeLessThan(20);
    other.disconnect();
    await heard();
    document.title = "Profile";
    await heard();
    expect(document.title).toBe("(3) Profile");
  });

  it("writes nothing for null or for the title that is there", async () => {
    const set = vi.spyOn(document, "title", "set");
    const { rerender } = render(<Title title={null} />);
    rerender(<Title title="Inbox" />);
    rerender(<Title title={(title) => ` ${title}\n`} />);
    await heard();
    expect(set).not.toHaveBeenCalled();
    set.mockRestore();
  });

  it("allows an empty title and makes one line of several", () => {
    const { rerender } = render(<Title title="" />);
    expect(document.title).toBe("");
    rerender(<Title title={"Two\nlines"} />);
    expect(document.title).toBe("Two lines");
  });

  it("leaves its title there with restore false, once in StrictMode too", () => {
    const strict = { wrapper: StrictMode };
    const first = render(<Title title={count(3)} restore={false} />, strict);
    expect(document.title).toBe("(3) Inbox");
    first.unmount();
    expect(document.title).toBe("(3) Inbox");
    render(<Title title="Sent" restore={false} />, strict).unmount();
    expect(document.title).toBe("Sent");
  });

  it("does nothing on a server", () => {
    renderToString(<Title title="Call" />);
    expect(document.title).toBe("Inbox");
  });
});
