import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion, triggerIntersection } from "../../../test/observers.js";
import { PreviewList, PreviewListItem, type PreviewListProps } from "./preview-list.js";

const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <PreviewListItem
      // biome-ignore lint/suspicious/noArrayIndexKey: the rows never change their order.
      key={index}
      href={`/work/${index}`}
      preview={<img src={`/${index}.jpg`} alt="" />}
    >
      Work {index}
    </PreviewListItem>
  ));

testEffectContract({
  slug: "preview-list",
  render: (props) => <PreviewList {...props}>{rows(3)}</PreviewList>,
});

/** A component of somebody's own that draws one row. */
const Own = ({ at }: { at: number }) => (
  <PreviewListItem href="/own" preview={<img src={`/own-${at}.jpg`} alt="" />}>
    Own {at}
  </PreviewListItem>
);

const list = () => screen.getByRole("list");
const link = (name: string) => screen.getByRole("link", { name });
const rowOf = (name: string) => link(name).closest("li") as HTMLElement;
const all = (what: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-preview-list-${what}]`),
];
const frame = () => all("frame")[0] as HTMLElement;
const isShown = () => frame().hasAttribute("data-on");
const byNumber = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });
/** The addresses in the frame, or beside the list. */
const drawn = () => all("slot").map((slot) => slot.querySelector("img")?.getAttribute("src") ?? "");
const shown = () =>
  all("slot")
    .filter((slot) => slot.dataset.at === "active")
    .map((slot) => slot.querySelector("img")?.getAttribute("src"));

const show = (props: Partial<PreviewListProps> = {}, count = 5) => {
  const result = render(
    <PreviewList aria-label="Work" {...props}>
      {props.children ?? rows(count)}
    </PreviewList>,
  );
  act(() => triggerIntersection(list(), true));
  return result;
};
const hover = (name: string, wait = 60, pointerType = "mouse") => {
  fireEvent.pointerEnter(rowOf(name), { pointerType });
  act(() => void vi.advanceTimersByTime(wait));
};

describe("Preview List", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is a list of links, which are named by their words alone", async () => {
    show({
      children: (
        <PreviewListItem href="/a" target="_blank" preview={<img src="/a.jpg" alt="A house" />}>
          A house for two painters
        </PreviewListItem>
      ),
    });
    expect(within(list()).getAllByRole("listitem")).toHaveLength(1);
    const house = link("A house for two painters");
    expect(house).toHaveAttribute("href", "/a");
    expect(house).toHaveAttribute("target", "_blank");
    expect(screen.queryByRole("img")).toBeNull();
    vi.useRealTimers();
    await expectNoA11yViolations(list());
  });

  it("draws a row with another component, such as a router's link", () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    show({
      children: (
        <PreviewListItem render={<a href="/router" data-router="" />} onClick={onClick}>
          Routed
        </PreviewListItem>
      ),
    });
    expect(link("Routed")).toHaveAttribute("data-router");
    fireEvent.click(link("Routed"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("has one frame for fifty rows, and only the first pictures in it", () => {
    show({}, 50);
    expect(all("frame")).toHaveLength(1);
    expect(drawn()).toEqual(["/0.jpg", "/1.jpg", "/2.jpg"]);
    expect(isShown()).toBe(false);
  });

  it("draws nothing into the frame while the list is far from the window", () => {
    render(<PreviewList>{rows(5)}</PreviewList>);
    expect(drawn()).toEqual([]);
    act(() => triggerIntersection(list(), true));
    expect(drawn()).toHaveLength(3);
  });

  it("shows the picture of the row that a pointer rests on, and those near it are fetched", () => {
    show({}, 50);
    hover("Work 20", 40);
    expect(isShown()).toBe(false);
    act(() => void vi.advanceTimersByTime(20));
    expect(isShown()).toBe(true);
    expect(shown()).toEqual(["/20.jpg"]);
    expect(rowOf("Work 20")).toHaveAttribute("data-active");
    expect(drawn().sort(byNumber)).toEqual([0, 1, 2, 18, 19, 20, 21, 22].map((at) => `/${at}.jpg`));
  });

  it("shows only the last of twenty that a pointer hurries over", () => {
    show({}, 50);
    for (let at = 5; at < 25; at++) hover(`Work ${at}`, 10);
    expect(isShown()).toBe(false);
    act(() => void vi.advanceTimersByTime(60));
    expect(shown()).toEqual(["/24.jpg"]);
    expect(drawn()).not.toContain("/12.jpg");
  });

  it("puts the pictures of the rows before and after on their side of it", () => {
    show();
    hover("Work 1");
    expect(all("slot").map((slot) => slot.dataset.at)).toEqual([
      "before",
      "active",
      "after",
      "after",
    ]);
  });

  it("slides only when the frame was there already", () => {
    show();
    hover("Work 1");
    expect(frame()).not.toHaveAttribute("data-preview-list-slides");
    hover("Work 3");
    expect(frame()).toHaveAttribute("data-preview-list-slides");
    fireEvent.pointerLeave(list(), { pointerType: "mouse" });
    hover("Work 0");
    expect(frame()).not.toHaveAttribute("data-preview-list-slides");
  });

  it("goes when the pointer leaves the list, also before it has come", () => {
    show();
    hover("Work 1");
    fireEvent.pointerLeave(list(), { pointerType: "mouse" });
    expect(isShown()).toBe(false);
    expect(rowOf("Work 1")).not.toHaveAttribute("data-active");
    hover("Work 2", 20);
    fireEvent.pointerLeave(list(), { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(500));
    expect(isShown()).toBe(false);
  });

  it("does nothing for a finger", () => {
    show();
    hover("Work 1", 500, "touch");
    expect(isShown()).toBe(false);
  });

  it("goes at a row without a picture, which is the row in question all the same", () => {
    show({
      children: [
        ...rows(2),
        <PreviewListItem key="bare" href="/bare">
          Bare
        </PreviewListItem>,
      ],
    });
    hover("Work 1");
    hover("Bare");
    expect(isShown()).toBe(false);
    expect(rowOf("Bare")).toHaveAttribute("data-active");
    hover("Work 0");
    expect(isShown()).toBe(true);
    expect(shown()).toEqual(["/0.jpg"]);
  });

  it("stands still for the keyboard, follows it from row to row, and goes with it", () => {
    show();
    act(() => link("Work 1").focus());
    expect(isShown()).toBe(true);
    expect(frame()).toHaveAttribute("data-stands");
    act(() => link("Work 2").focus());
    expect(shown()).toEqual(["/2.jpg"]);
    expect(frame()).toHaveAttribute("data-preview-list-slides");
    act(() => link("Work 2").blur());
    expect(isShown()).toBe(false);
  });

  it("is put away with Escape", () => {
    show();
    act(() => link("Work 1").focus());
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(isShown()).toBe(false);
    expect(link("Work 1")).toHaveFocus();
  });

  it("stands still with reduced motion", () => {
    setReducedMotion(true);
    show();
    hover("Work 1");
    expect(isShown()).toBe(true);
    expect(frame()).toHaveAttribute("data-stands");
  });

  it("counts the rows that are there, whatever stands between them", () => {
    show({ children: [null, <Own key="1" at={1} />, false, <Own key="2" at={2} />] });
    hover("Own 2");
    expect(all("slot").map((slot) => slot.dataset.at)).toEqual(["before", "active"]);
  });

  it("shows the first picture beside the list from the server on, and keeps the last one", () => {
    const page = <PreviewList place="side">{rows(6)}</PreviewList>;
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(<StrictMode>{page}</StrictMode>);
    expect(shown()).toEqual(["/0.jpg"]);
    expect(drawn()).toHaveLength(3);
    const picture = all("slot")[0]?.querySelector("img");
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(box, <StrictMode>{page}</StrictMode>, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(all("slot")[0]?.querySelector("img")).toBe(picture);
    hover("Work 3");
    fireEvent.pointerLeave(list(), { pointerType: "mouse" });
    expect(shown()).toEqual(["/3.jpg"]);
    act(() => root?.unmount());
    box.remove();
  });

  it("has one row open at all times, so that the list keeps its height", () => {
    show({ place: "row" });
    const open = () => all("open").map((part) => part.hasAttribute("data-on"));
    expect(open()).toEqual([true, false, false, false, false]);
    hover("Work 2");
    expect(open()).toEqual([false, false, true, false, false]);
    fireEvent.pointerLeave(list(), { pointerType: "mouse" });
    expect(open()).toEqual([false, false, true, false, false]);
  });

  it("has the small pictures in the server's page, and drops them where the frame shows", () => {
    const html = renderToString(<PreviewList>{rows(5)}</PreviewList>);
    expect(html.match(/<img /g)).toHaveLength(5);
    show();
    expect(all("thumb")).toHaveLength(5);
    expect(all("thumb").flatMap((thumb) => [...thumb.children])).toEqual([]);
  });

  it("keeps the small ones in a narrow list, and draws nothing into a frame there", () => {
    const style = document.createElement("style");
    // As the container query does in a browser.
    style.textContent = "[data-preview-list-stand]{display:none}";
    document.head.append(style);
    show();
    expect(all("thumb").map((thumb) => thumb.querySelector("img")?.getAttribute("src"))).toEqual(
      [0, 1, 2, 3, 4].map((at) => `/${at}.jpg`),
    );
    expect(drawn()).toEqual([]);
    style.remove();
  });

  it("has no small pictures when it is told so, nor for a row without a picture", () => {
    show({ narrow: "none" }).unmount();
    expect(all("thumb")).toEqual([]);
    show({ children: <PreviewListItem href="/">Bare</PreviewListItem> });
    expect(all("thumb")).toEqual([]);
  });

  it("says where a row belongs that stands alone", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PreviewListItem>Alone</PreviewListItem>)).toThrow(
      "goes into a PreviewList",
    );
    quiet.mockRestore();
  });
});
