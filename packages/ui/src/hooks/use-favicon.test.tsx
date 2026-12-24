import { act, render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseFaviconOptions, useFavicon } from "./use-favicon.js";

function Icon(options: UseFaviconOptions) {
  useFavicon(options);
  return null;
}

const page =
  '<link rel="icon" href="/small.png" sizes="16x16"><link rel="stylesheet" href="/a.css">' +
  '<link rel="shortcut icon" href="/large.png" sizes="48x48"><link rel="apple-touch-icon" href="/t.png">';

/** The addresses that were asked for, and those that can't be read. */
let asked: string[];
let broken: string[];
/** What was written on each canvas. */
let written: string[];
let drawings = 0;

class FakeImage {
  naturalWidth = 32;
  naturalHeight = 32;
  onload = () => {};
  onerror = () => {};
  set src(value: string) {
    asked.push(value.replace(/^https?:\/\/[^/]+/, ""));
    const isBroken = broken.some((each) => value.endsWith(each));
    queueMicrotask(() => (isBroken ? this.onerror() : this.onload()));
  }
}

/** The icons that a browser would take. */
const icons = () =>
  [...document.querySelectorAll("link")]
    .filter((link) => link.relList.contains("icon"))
    .map((link) => link.getAttribute("href"));
const later = (ms = 300) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  asked = [];
  broken = [];
  written = [];
  document.head.innerHTML = `<title>(3) Inbox</title>${page}`;
  vi.stubGlobal("Image", FakeImage);
  const context = new Proxy({} as Record<string, unknown>, {
    get: (own, name) => {
      if (name === "getImageData") return () => ({ data: [200, 0, 0, 255] });
      if (name === "fillText") return (text: string) => written.push(text);
      if (name === "canvas") return { toDataURL: () => `data:image/png,${++drawings}` };
      return own[name as string] ?? (() => {});
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useFavicon", () => {
  it("marks the largest of the page's icons and gives all back untouched, in order", async () => {
    const before = document.head.innerHTML;
    const { unmount } = render(<Icon badge={3} />, { wrapper: StrictMode });
    await later();
    expect(asked).toEqual(["/large.png"]);
    expect(written).toEqual(["3"]);
    expect(icons()).toEqual([expect.stringMatching(/^data:/)]);
    unmount();
    expect(document.head.innerHTML).toBe(before);
  });

  it("draws nothing for 0, false, NaN or nothing at all", async () => {
    const before = document.head.innerHTML;
    render([
      <Icon key="a" badge={0} />,
      <Icon key="b" badge={false} />,
      <Icon key="c" badge={Number.NaN} progress={Number.NaN} />,
      <Icon key="d" />,
    ]);
    await later();
    expect(document.head.innerHTML).toBe(before);
    expect(asked).toEqual([]);
  });

  it("writes figures up to 99 and leaves more to a dot", async () => {
    const { rerender } = render(<Icon badge={99} />);
    await later();
    rerender(<Icon badge={100} />);
    await later();
    rerender(<Icon badge />);
    await later();
    expect(written).toEqual(["99"]);
    expect(icons()).toHaveLength(1);
  });

  it("draws the first letter of the title when the icon can't be read, and says why once", async () => {
    broken = ["/unread.png"];
    document.head.innerHTML = '<title>(3) inbox</title><link rel="icon" href="/unread.png">';
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Icon badge />);
    await later();
    rerender(<Icon progress={0.5} />);
    await later();
    expect(written).toEqual(["I", "I"]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("/unread.png");
  });

  it("shows another icon without drawing it, and marks that one when both are asked for", async () => {
    const { rerender } = render(<Icon href="/staging.png" />);
    await later();
    expect(icons()).toEqual(["/staging.png"]);
    expect(asked).toEqual([]);
    rerender(<Icon href="/staging.png" badge />);
    await later();
    expect(asked).toEqual(["/staging.png"]);
    expect(icons()).toEqual([expect.stringMatching(/^data:/)]);
  });

  it("gives the icon to the last that asks, and then to the one before", async () => {
    const icon = (key: string, badge: number) => <Icon key={key} badge={badge} />;
    const { rerender } = render([icon("a", 1), icon("b", 2), icon("c", 0)]);
    await later();
    expect(written).toEqual(["2"]);
    rerender([icon("a", 1), icon("c", 0)]);
    await later();
    expect(written).toEqual(["2", "1"]);
    rerender([icon("c", 0)]);
    expect(icons()).toEqual(["/small.png", "/large.png"]);
  });

  it("draws at most four times in a second, and the last state in the end", async () => {
    const { rerender } = render(<Icon progress={0} />);
    await later();
    const before = drawings;
    for (let step = 1; step <= 50; step++) {
      rerender(<Icon progress={step / 50} />);
      await later(20);
    }
    expect(drawings - before).toBeLessThanOrEqual(5);
    await later();
    const last = drawings;
    rerender(<Icon progress={2} />);
    await later();
    expect(drawings).toBe(last);
  });

  it("draws anew on the icon that a router brings", async () => {
    const { unmount } = render(<Icon badge />);
    await later();
    for (const link of document.querySelectorAll('link[href$=".png"]')) link.remove();
    document.head.insertAdjacentHTML("beforeend", '<link rel="icon" href="/shop.png">');
    await later();
    expect(asked.at(-1)).toBe("/shop.png");
    expect(icons()).toEqual([expect.stringMatching(/^data:/)]);
    unmount();
    expect(icons()).toEqual(["/shop.png"]);
  });

  it("puts its icon back when a script clears all icons away", async () => {
    render(<Icon badge />);
    await later();
    for (const link of document.querySelectorAll("link")) link.remove();
    document.head.insertAdjacentHTML("beforeend", '<link rel="icon" href="/large.png">');
    await later();
    expect(icons()).toEqual([expect.stringMatching(/^data:/)]);
  });

  it("looks for /favicon.ico when the page names no icon", async () => {
    document.head.innerHTML = "<title>Inbox</title>";
    render(<Icon badge />).unmount();
    render(<Icon badge />);
    await later();
    expect(asked).toEqual(["/favicon.ico"]);
  });

  it("does nothing on a server", () => {
    const before = document.head.innerHTML;
    renderToString(<Icon badge />);
    vi.advanceTimersByTime(1000);
    expect(document.head.innerHTML).toBe(before);
  });
});
