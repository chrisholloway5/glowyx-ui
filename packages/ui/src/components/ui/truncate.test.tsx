import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import { Truncate, type TruncateProps } from "./truncate.js";

const root = () => document.querySelector("[data-slot=truncate]") as HTMLElement;
const halves = (props: TruncateProps) => {
  const { container, unmount } = render(<Truncate at="middle" {...props} />);
  const drawn = container.querySelector("[data-slot=truncate-halves]");
  const found = drawn && [drawn.getAttribute("data-head"), drawn.getAttribute("data-tail")];
  unmount();
  return found;
};

/** jsdom lays nothing out: every box has this much room, and every text this length. */
let room = 200;
let length = 100;
beforeEach(() => {
  [room, length] = [200, 100];
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(() => room);
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(() => length);
  vi.spyOn(Element.prototype, "getClientRects").mockImplementation(
    () => [new DOMRect(0, 0, room, 20)] as unknown as DOMRectList,
  );
  Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const measure = () =>
  act(() => {
    for (const box of document.querySelectorAll("[data-slot=truncate-box]")) triggerResize(box);
  });
const cutIt = () => {
  length = 300;
  measure();
};
const popup = () => document.querySelector("[data-slot=tooltip-content]");

describe("Truncate", () => {
  it("is a span with the text once, and the caller's props on it", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <Truncate ref={ref} className="font-mono" id="name" style={{ width: 80 }}>
        report.pdf
      </Truncate>,
    );
    expect(root()).toBe(ref.current);
    expect(root().tagName).toBe("SPAN");
    expect(root()).toHaveAttribute("id", "name");
    expect(root()).toHaveStyle({ width: "80px" });
    expect(root()).toHaveClass("max-w-full", "font-mono");
    expect(root().textContent).toBe("report.pdf");
  });

  it("without a cut has no tab stop and no tooltip", async () => {
    render(<Truncate>report.pdf</Truncate>);
    measure();
    expect(root()).not.toHaveAttribute("tabindex");
    expect(root()).not.toHaveAttribute("data-cut");
    await userEvent.hover(root());
    act(() => root().focus());
    expect(popup()).toBeNull();
  });

  it("with a cut is a tab stop, whose tooltip has the whole text and closes with Escape", async () => {
    render(<Truncate>report.pdf</Truncate>);
    cutIt();
    expect(root()).toHaveAttribute("data-cut");
    expect(root()).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("group", { name: "report.pdf" })).toBe(root());
    await userEvent.tab();
    expect(root()).toHaveFocus();
    expect(popup()).toHaveTextContent("report.pdf");
    await userEvent.keyboard("{Escape}");
    // It leaves with a transition, which a busy machine ends late.
    await waitFor(() => expect(popup()).toBeNull());
  });

  it("that is no longer cut keeps the focus until it goes, and then is no tab stop", async () => {
    render(<Truncate>report.pdf</Truncate>);
    cutIt();
    await userEvent.tab();
    length = 100;
    measure();
    expect(root()).toHaveFocus();
    expect(root()).toHaveAttribute("tabindex", "0");
    // Cut again and back, all with the focus on it.
    cutIt();
    length = 100;
    measure();
    await userEvent.tab();
    expect(root()).not.toHaveFocus();
    expect(root()).not.toHaveAttribute("tabindex");
    cutIt();
    expect(root()).toHaveAttribute("tabindex", "0");
  });

  it("doesn't open by itself when it is cut again and nobody points at it any more", async () => {
    render(<Truncate>report.pdf</Truncate>);
    cutIt();
    await userEvent.hover(root());
    await waitFor(() => expect(popup()).toHaveAttribute("data-open"));
    length = 100;
    measure();
    await userEvent.unhover(root());
    cutIt();
    expect(document.querySelector("[data-slot=tooltip-content][data-open]")).toBeNull();
  });

  it("in a control adds no tab stop, and opens with the control's focus", async () => {
    render(
      <button type="button">
        <Truncate>first long name</Truncate>
        <Truncate>second long name</Truncate>
      </button>,
    );
    cutIt();
    for (const each of document.querySelectorAll("[data-slot=truncate]")) {
      expect(each).not.toHaveAttribute("tabindex");
    }
    await userEvent.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    // One tooltip, not one over the other.
    expect(document.querySelectorAll("[data-slot=tooltip-content]")).toHaveLength(1);
    expect(popup()).toHaveTextContent("first long name");
    await userEvent.tab();
    await waitFor(() => expect(popup()).toBeNull());
  });

  it("does as focusable says", () => {
    const { rerender } = render(<Truncate focusable>a</Truncate>);
    expect(root()).toHaveAttribute("tabindex", "0");
    rerender(<Truncate focusable={false}>a</Truncate>);
    cutIt();
    expect(root()).not.toHaveAttribute("tabindex");
  });

  it("without a tooltip never opens, nor stops Tab", async () => {
    render(<Truncate tooltip={false}>report.pdf</Truncate>);
    cutIt();
    expect(root()).not.toHaveAttribute("tabindex");
    await userEvent.hover(root());
    expect(popup()).toBeNull();
  });

  it("opens under a finger that rests, and closes with the next touch", () => {
    vi.useFakeTimers();
    render(<Truncate>report.pdf</Truncate>);
    cutIt();
    const at = { pointerType: "touch", clientX: 10, clientY: 10 };
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    fireEvent.pointerDown(root(), at);
    wait(300);
    fireEvent.pointerUp(root(), at);
    wait(500);
    expect(popup()).toBeNull();

    // A finger that scrolls the page.
    fireEvent.pointerDown(root(), at);
    fireEvent.pointerMove(root(), { ...at, clientY: 40 });
    wait(600);
    expect(popup()).toBeNull();

    fireEvent.pointerDown(root(), at);
    wait(600);
    expect(popup()).toHaveTextContent("report.pdf");
    fireEvent.pointerUp(root(), at);
    // Phones click after it as well.
    fireEvent.click(root());
    wait(600);
    expect(popup()).toHaveAttribute("data-open");
    fireEvent.pointerDown(document.body, at);
    // It is on its way out: the frame it waits for doesn't come here.
    expect(popup()).toHaveAttribute("data-closed");
  });

  it("keeps the caller's own handlers", () => {
    const down = vi.fn();
    render(<Truncate onPointerDown={down}>a</Truncate>);
    fireEvent.pointerDown(root());
    expect(down).toHaveBeenCalledTimes(1);
  });

  describe("in the middle", () => {
    it("keeps so many characters at the end", () => {
      expect(halves({ children: "quarterly-report-2.pdf" })).toEqual([
        "quarterly-repo",
        "rt-2.pdf",
      ]);
      expect(halves({ keepEnd: 4, children: "quarterly-report-2.pdf" })?.[1]).toBe(".pdf");
      expect(halves({ keepEnd: Number.NaN, children: "quarterly-report-2.pdf" })?.[1]).toBe(
        "rt-2.pdf",
      );
    });

    it("keeps a file's ending, and what tells two files apart before it", () => {
      const tail = (children: string) => halves({ keepEnd: "extension", children })?.[1];
      expect(tail("report-final-2.pdf")).toBe("l-2.pdf");
      expect(tail("backup-of-everything.tar.gz")).toBe("ing.tar.gz");
      // No ending, and a sentence with a full stop: as without the word.
      expect(tail("Makefile-of-the-shop")).toBe("the-shop");
      expect(tail("He came. And then he left again")).toBe("ft again");
    });

    it("leaves a short text as it is", () => {
      expect(halves({ children: "notes.txt" })).toBeNull();
      expect(halves({ children: "" })).toBeNull();
    });

    it("cuts no sign in two, and keeps the spaces at the cut", () => {
      const family = "👩‍👩‍👧";
      expect(halves({ keepEnd: 3, children: `holiday ${family}${family}é` })).toEqual([
        "holiday ",
        `${family}${family}é`,
      ]);
      expect(halves({ keepEnd: 3, children: "a long day" })).toEqual(["a long ", "day"]);
    });

    it("keeps the joined form of Arabic letters at the cut", () => {
      expect(halves({ keepEnd: 3, children: "تقرير نهائي" })).toEqual([
        "تقرير نه\u200d",
        "\u200dائي",
      ]);
    });

    it("has the whole text once, for whoever reads, finds or copies it", () => {
      render(<Truncate at="middle">quarterly-report-2.pdf</Truncate>);
      expect(root().textContent).toBe("quarterly-report-2.pdf");
      expect(screen.getByText("quarterly-report-2.pdf")).toHaveAttribute(
        "data-slot",
        "truncate-text",
      );
    });
  });

  it("gives the text its own direction, and turns the line round to cut the start", () => {
    const { rerender } = render(<Truncate at="start">/usr/share/</Truncate>);
    const box = () => root().firstElementChild;
    expect(box()).toHaveClass("[direction:rtl]");
    expect(box()?.firstElementChild).toHaveAttribute("dir", "ltr");
    rerender(<Truncate at="start">1. تقرير</Truncate>);
    expect(box()).toHaveClass("[direction:ltr]");
    expect(box()?.firstElementChild).toHaveAttribute("dir", "rtl");
    rerender(<Truncate>تقرير</Truncate>);
    expect(box()).toHaveAttribute("dir", "rtl");
  });

  it("is one line whatever is in it, also what JSX makes of a text and a number", () => {
    render(<Truncate>{["Room\n  ", 12]}</Truncate>);
    expect(root().textContent).toBe("Room 12");
  });

  it("renders on a server as it will be", () => {
    const html = renderToStaticMarkup(<Truncate at="middle">quarterly-report-2.pdf</Truncate>);
    expect(html).toContain('data-tail="rt-2.pdf"');
    expect(html).not.toContain("tabindex");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<Truncate at="middle">quarterly-report-2.pdf</Truncate>);
    cutIt();
    await expectNoA11yViolations(container);
  });
});
