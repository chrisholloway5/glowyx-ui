import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  TableOfContents,
  type TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsProgress,
  useHeadings,
} from "./table-of-contents.js";

const items: TableOfContentsItem[] = [
  { id: "start", label: "Start", level: 2 },
  { id: "tools", label: "Tools", level: 3 },
  { id: "finish", label: "Finish", level: 2 },
];

/** The list as text: "Start(Tools) Finish". */
function outline(list: Element): string {
  return Array.from(list.children, (entry) => {
    const inside = entry.querySelector(":scope > ul");
    const label = entry.querySelector("a")?.textContent;
    return inside ? `${label}(${outline(inside)})` : label;
  }).join(" ");
}
const shown = () =>
  outline(document.querySelector("[data-slot=table-of-contents-items]") as Element);

beforeEach(() => {
  // jsdom lays nothing out, so everything counts as drawn and stands at 0.
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
    new DOMRect(),
  ] as unknown as DOMRectList);
  Element.prototype.scrollTo = vi.fn() as unknown as Element["scrollTo"];
});
afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, "scrollTo");
  history.replaceState(null, "", "/");
});

describe("TableOfContents with items", () => {
  it("is a named landmark with nested links in the server's HTML", () => {
    document.body.innerHTML = renderToString(<TableOfContents items={items} />);
    expect(screen.getByRole("navigation", { name: "On this page" })).toBeInTheDocument();
    expect(shown()).toBe("Start(Tools) Finish");
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("href", "#tools");
    document.body.innerHTML = "";
  });

  it.each([
    ["a jump from 2 to 4 as one step", [2, 4, 3, 2], "0(1 2) 3"],
    ["a list that begins further in", [3, 2, 3], "0 1(2)"],
    ["three levels", [2, 3, 4, 2], "0(1(2)) 3"],
  ])("shows %s", (_, levels, expected) => {
    const list = levels.map((level, i) => ({ id: `h${i}`, label: `${i}`, level }));
    render(<TableOfContents items={list} />);
    expect(shown()).toBe(expected);
  });

  it("draws nothing with fewer than two, unless min says so", () => {
    const { container, rerender } = render(<TableOfContents items={items.slice(0, 1)} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<TableOfContents items={items.slice(0, 1)} min={1} />);
    expect(screen.getByRole("link", { name: "Start" })).toBeInTheDocument();
  });

  it("takes links of the caller's own, and passes its props on", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <TableOfContents ref={ref} items={items} label="Contents" className="w-56" variant="plain">
        <TableOfContentsProgress />
        <TableOfContentsList>
          <li>
            <TableOfContentsLink href="#start">The start</TableOfContentsLink>
          </li>
        </TableOfContentsList>
      </TableOfContents>,
    );
    expect(ref.current).toBe(screen.getByRole("navigation", { name: "Contents" }));
    expect(ref.current).toHaveClass("w-56", "[position:sticky]");
    expect(shown()).toBe("The start");
    await expectNoA11yViolations(container);
  });

  it("names the dots, and has no bar when phones get nothing", () => {
    render(<TableOfContents items={items} variant="dots" phone="hidden" />);
    expect(screen.getByRole("link", { name: "Tools" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("navigation")).toHaveClass("max-lg:hidden");
  });

  it("throws a clear error for a part on its own", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TableOfContentsList />)).toThrow("inside a <TableOfContents>");
  });
});

function Page({ trackHash = false }: { trackHash?: boolean }) {
  return (
    <>
      <TableOfContents items={items} trackHash={trackHash} />
      <h2 id="start">Start</h2>
      <h3 id="tools">Tools</h3>
    </>
  );
}

describe("a link", () => {
  it("moves the focus to its heading and becomes the current one", async () => {
    render(<Page />);
    await userEvent.click(screen.getByRole("link", { name: "Tools" }));
    expect(screen.getByRole("heading", { name: "Tools" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Tools" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "Start" })).not.toHaveAttribute("aria-current");
    expect(location.hash).toBe("#tools");
  });

  it("is an ordinary link with a key held, and without its heading", async () => {
    const left: boolean[] = [];
    const note = (event: Event) => {
      left.push(!event.defaultPrevented);
      event.preventDefault();
    };
    document.addEventListener("click", note);
    render(<Page />);
    const user = userEvent.setup();
    await user.keyboard("{Control>}");
    await user.click(screen.getByRole("link", { name: "Tools" }));
    await user.keyboard("{/Control}");
    await user.click(screen.getByRole("link", { name: "Finish" }));
    document.removeEventListener("click", note);
    expect(left).toEqual([true, true]);
  });
});

describe("the bar", () => {
  const bar = () => screen.getByRole("button", { name: /On this page/ });
  const list = () => document.querySelector("[data-slot=table-of-contents-list]") as HTMLElement;

  it("unfolds, shows the current section, and closes when a link is chosen", async () => {
    render(<Page />);
    expect(bar()).toHaveAttribute("aria-expanded", "false");
    expect(bar()).toHaveAttribute("aria-controls", list().id);
    await userEvent.click(bar());
    expect(bar()).toHaveAttribute("aria-expanded", "true");
    expect(list()).toHaveClass("absolute");
    await userEvent.click(screen.getByRole("link", { name: "Tools" }));
    expect(bar()).toHaveAttribute("aria-expanded", "false");
    expect(within(bar()).getByText("Tools")).toBeInTheDocument();
  });

  it("closes with Escape, which gives the focus back and goes no further", async () => {
    const outside = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog around it
      <div onKeyDown={outside}>
        <Page />
      </div>,
    );
    await userEvent.click(bar());
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Start" })).toHaveFocus();
    outside.mockClear();
    await userEvent.keyboard("{Escape}");
    expect(bar()).toHaveFocus();
    expect(bar()).toHaveAttribute("aria-expanded", "false");
    expect(outside).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(outside).toHaveBeenCalled();
  });

  it("closes with a press or the focus elsewhere", async () => {
    render(
      <>
        <Page />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.click(bar());
    await userEvent.click(document.body);
    expect(bar()).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(bar());
    act(() => screen.getByRole("button", { name: "Next" }).focus());
    expect(bar()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("trackHash", () => {
  it("replaces the address as one reads on, and leaves the first one alone", async () => {
    history.replaceState({ router: 1 }, "", "/guide?a=1");
    const before = history.length;
    // The first section stands at the top from the start.
    let current = 1;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const place = ["start", "tools"].indexOf(this.id);
      return new DOMRect(0, place < 0 ? 0 : place < current ? 0 : 500, 100, 20);
    });
    render(<Page trackHash />);
    await new Promise((resolve) => setTimeout(resolve, 230));
    expect(location.href).toMatch(/\/guide\?a=1$/);
    current = 2;
    act(() => void document.dispatchEvent(new Event("scroll")));
    await waitFor(() => expect(location.href).toMatch(/\/guide\?a=1#tools$/));
    expect(history.length).toBe(before);
    expect(history.state).toEqual({ router: 1 });
  });
});

function Collected({ html, levels }: { html: string; levels?: number[] }) {
  const text = useRef<HTMLDivElement>(null);
  const headings = useHeadings(text, { levels });
  return (
    <>
      <output>
        {headings.map(({ id, label, level }) => `${level}:${id}:${label}`).join("\n")}
      </output>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: the text of a page */}
      <div ref={text} data-testid="text" dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
const collected = () => screen.getByRole("status").textContent?.split("\n");

describe("useHeadings", () => {
  it("makes ids in any script, and numbers equal ones", () => {
    render(
      <Collected
        html={
          "<h2>Don't panic!</h2><h2>Größe &amp; Maß</h2><h3>はじめに</h3><h2>Setup</h2><h2>Setup</h2>" +
          '<h2 id="own">Setup</h2><h2 id="own">Again</h2><h2>…</h2><h2></h2><h4>Deep</h4>'
        }
      />,
    );
    expect(collected()).toEqual([
      "2:dont-panic:Don't panic!",
      "2:größe-maß:Größe & Maß",
      "3:はじめに:はじめに",
      "2:setup:Setup",
      "2:setup-2:Setup",
      "2:own:Setup",
      "2:again:Again",
      "2:section:…",
    ]);
  });

  it("leaves out what isn't part of the words", () => {
    render(
      <Collected
        html={
          '<h2 id="a"><a href="#a">#</a> Two<br>lines <svg><title>Pin</title></svg><button>Copy</button></h2>' +
          '<h2 id="b"><a href="#b">All of <em>it</em></a></h2>' +
          '<h2 id="c">Read <a href="/more">more</a><span aria-hidden="true">!</span></h2>'
        }
      />,
    );
    expect(collected()).toEqual(["2:a:Two lines", "2:b:All of it", "2:c:Read more"]);
  });

  it("skips what isn't shown, and takes the levels it is given", () => {
    render(
      <Collected
        levels={[2, 4]}
        html={
          '<details><summary><h2 id="a">Open me</h2></summary><h2 id="b">Inside</h2></details>' +
          '<div hidden><h2 id="c">Other tab</h2></div><div data-toc="off"><h2 id="d">Advert</h2></div>' +
          '<h3 id="e">Third</h3><h4 id="f">Fourth</h4>'
        }
      />,
    );
    expect(collected()).toEqual(["2:a:Open me", "4:f:Fourth"]);
  });

  it("hears of headings that come, change and open later", async () => {
    render(<Collected html={'<details><h2 id="b">Inside</h2></details>'} />);
    expect(collected()).toEqual([""]);
    const text = screen.getByTestId("text");
    text.querySelector("details")?.setAttribute("open", "");
    text.insertAdjacentHTML("beforeend", "<h2>Later</h2>");
    await waitFor(() => expect(collected()).toEqual(["2:b:Inside", "2:later:Later"]));
  });

  it("jumps to a heading whose address was only made now", () => {
    history.replaceState(null, "", "/#gr%C3%B6%C3%9Fe");
    const jump = vi.fn();
    Element.prototype.scrollIntoView = jump;
    render(<Collected html="<h2>Größe</h2><h2>Setup</h2>" />);
    expect(jump).toHaveBeenCalledTimes(1);
    expect(jump.mock.contexts[0]).toHaveTextContent("Größe");
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("finds the text of a page by itself, also when it comes later", async () => {
    render(<TableOfContents />);
    expect(screen.queryByRole("navigation")).toBeNull();
    const main = document.body.appendChild(document.createElement("main"));
    main.innerHTML = "<h2>One</h2><h2>Two</h2>";
    await waitFor(() => expect(shown()).toBe("One Two"));
    main.remove();
    await waitFor(() => expect(screen.queryByRole("navigation")).toBeNull());
  });
});
