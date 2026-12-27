import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SeriesPicker, type SeriesPickerProps, useSeriesColors } from "./series-picker.js";

const series = [
  { id: "se", label: "Stockholm", group: "Sweden" },
  { id: "go", label: "Gothenburg", group: "Sweden" },
  { id: "ma", label: "Malmö", group: "Sweden", detail: "since 2024" },
  { id: "os", label: "Oslo", group: "Norway" },
];
const change = vi.fn();
const hover = vi.fn();
const picker = (props: Partial<SeriesPickerProps> & { ref?: Ref<HTMLElement> } = {}) => (
  <SeriesPicker
    series={series}
    variant="panel"
    locale="en-US"
    onValueChange={change}
    onHover={hover}
    {...props}
  />
);
const search = () => screen.getByRole("combobox", { name: "Find a series" });
const option = (name: RegExp | string) => screen.getByRole("option", { name });
const selected = () =>
  screen
    .queryAllByRole("option", { selected: true })
    .map((one) => one.querySelector("[data-slot=series-picker-label]")?.textContent);
const chips = () =>
  [...document.querySelectorAll("[data-slot=series-picker-chip]")].map(
    (one) => (one as HTMLElement).dataset.series,
  );
const colorOf = (id: string) =>
  document
    .querySelector<HTMLElement>(`[data-series="${id}"] [style]`)
    ?.style.getPropertyValue("--chart-color");
const type = (key: string, more = {}) => fireEvent.keyDown(search(), { key, ...more });

beforeEach(() => {
  change.mockClear();
  hover.mockClear();
});

describe("SeriesPicker", () => {
  it("offers the series in their groups, and says which are chosen and how many may be", () => {
    render(picker({ defaultValue: ["go", "os"] }));
    expect(screen.getByRole("group", { name: "Series" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Sweden" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("group", { name: "Norway" })).getAllByRole("option"),
    ).toHaveLength(1);
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    expect(selected()).toEqual(["Gothenburg", "Oslo"]);
    expect(option(/Oslo/)).toHaveAccessibleName(/chosen, 2 of 8/);
    expect(chips()).toEqual(["go", "os"]);
    expect(option(/Malmö/)).toHaveTextContent("since 2024");
  });

  it("takes the app's name, class and ref", () => {
    const ref = createRef<HTMLElement>();
    render(picker({ ref, className: "opacity-50", labels: { name: "Städer" } }));
    expect(ref.current).toBe(screen.getByRole("group", { name: "Städer" }));
    expect(ref.current).toHaveClass("opacity-50");
  });

  it("chooses and lets go by mouse and by key, and keeps the focus in the search", async () => {
    render(picker());
    await userEvent.click(option(/Oslo/));
    expect(change).toHaveBeenLastCalledWith(["os"]);
    await userEvent.click(search());
    type("ArrowUp");
    type("Enter");
    expect(change).toHaveBeenLastCalledWith(["os", "ma"]);
    expect(search()).toHaveAttribute("aria-activedescendant", option(/Malmö/).id);
    type("Enter", { repeat: true });
    expect(change).toHaveBeenCalledTimes(2);
    type("Enter");
    expect(selected()).toEqual(["Oslo"]);
    await userEvent.click(option(/Oslo/));
    expect(document.activeElement).toBe(search());
    expect(selected()).toEqual([]);
  });

  it("moves through the options and says which to light, leaving an input method alone", () => {
    render(picker());
    type("ArrowDown");
    expect(hover).toHaveBeenLastCalledWith("go");
    type("PageDown");
    expect(hover).toHaveBeenLastCalledWith("os");
    type("PageUp");
    expect(hover).toHaveBeenLastCalledWith("se");
    type("ArrowDown", { keyCode: 229 });
    type("Enter", { isComposing: true });
    expect(change).not.toHaveBeenCalled();
    fireEvent.blur(search());
    expect(hover).toHaveBeenLastCalledWith(null);
  });

  it("marks an option once somebody is there, and not on a page at rest", () => {
    render(picker());
    const marked = () => document.querySelector("[data-active]")?.id;
    expect(marked()).toBeUndefined();
    act(() => search().focus());
    expect(marked()).toBe(option(/Stockholm/).id);
    act(() => search().blur());
    expect(marked()).toBeUndefined();
    fireEvent.pointerMove(option(/Oslo/), { pointerType: "touch" });
    expect(marked()).toBeUndefined();
    fireEvent.pointerMove(option(/Oslo/), { pointerType: "mouse" });
    expect(marked()).toBe(option(/Oslo/).id);
    expect(hover).toHaveBeenLastCalledWith("os");
  });

  it("puts a line out again when its chip goes, when somebody types, and when the pointer leaves", () => {
    render(picker({ defaultValue: ["se", "os"] }));
    const remove = screen.getByRole("button", { name: "Remove Oslo" });
    fireEvent.pointerEnter(remove.closest("li") as Element);
    expect(hover).toHaveBeenLastCalledWith("os");
    act(() => remove.focus());
    fireEvent.click(remove);
    expect(hover).toHaveBeenLastCalledWith(null);
    type("ArrowDown");
    expect(hover).toHaveBeenLastCalledWith("go");
    fireEvent.change(search(), { target: { value: "oslo" } });
    expect(hover).toHaveBeenLastCalledWith(null);
    type("ArrowDown");
    type("Escape");
    expect(hover).toHaveBeenLastCalledWith(null);
    fireEvent.pointerMove(option(/Malmö/));
    // The keys go on while the mouse rests, and the list moves away from under it.
    type("ArrowDown");
    fireEvent.pointerLeave(option(/Malmö/));
    expect(hover).toHaveBeenLastCalledWith("os");
    fireEvent.pointerLeave(option(/Oslo/));
    expect(hover).toHaveBeenLastCalledWith(null);
  });

  it("says how many are chosen once it is so, whoever changed it, and nothing when the app refuses", () => {
    vi.useFakeTimers();
    const said = () => {
      act(() => vi.advanceTimersByTime(1000));
      const all = screen.getAllByRole("status").map((one) => one.textContent);
      act(() => vi.advanceTimersByTime(6000));
      return all.filter(Boolean);
    };
    const { rerender } = render(picker({ value: ["se", "go"] }));
    expect(said()).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Only this one: Stockholm" }));
    expect(change).toHaveBeenLastCalledWith(["se"]);
    expect(said()).toEqual([]);
    rerender(picker({ value: ["se"] }));
    expect(said()).toEqual(["Series: 1 chosen"]);
    rerender(picker({ value: ["se"] }));
    expect(said()).toEqual([]);
    vi.useRealTimers();
  });

  it("keeps what was typed before a server's page woke up", async () => {
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(picker());
    (box.querySelector("input") as HTMLInputElement).value = "oslo";
    const root = await act(async () => hydrateRoot(box, picker()));
    expect(search()).toHaveValue("oslo");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    act(() => root.unmount());
    box.remove();
  });

  it("keeps its keys from the page and from a form around it", () => {
    render(picker());
    expect(search()).toHaveAttribute("aria-autocomplete", "list");
    // false: the page doesn't scroll, and a form isn't sent.
    for (const key of ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Enter"]) {
      expect(type(key)).toBe(false);
    }
    for (const key of ["ArrowLeft", "Home", "a"]) expect(type(key)).toBe(true);
    const outside = vi.fn();
    document.addEventListener("keydown", outside);
    fireEvent.change(search(), { target: { value: "os" } });
    expect(type("Escape")).toBe(false);
    expect(search()).toHaveValue("");
    expect(outside).not.toHaveBeenCalled();
    // The next one is for what stands around it, such as its popup.
    expect(type("Escape")).toBe(true);
    expect(outside).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", outside);
  });

  it("goes on with the keys from the option that was pressed", () => {
    render(picker());
    fireEvent.click(option(/Gothenburg/));
    type("ArrowDown");
    type("Enter");
    expect(change).toHaveBeenLastCalledWith(["go", "ma"]);
  });

  it("finds a series that has no group", () => {
    render(
      picker({
        series: [
          { id: "a", label: "Alpha" },
          { id: "b", label: "Beta" },
        ],
      }),
    );
    fireEvent.change(search(), { target: { value: "bet" } });
    expect(screen.getAllByRole("option")).toEqual([option(/Beta/)]);
    fireEvent.change(search(), { target: { value: "  " } });
    expect(screen.getAllByRole("option")).toHaveLength(2);
    // Only the picker itself: no group without a name.
    expect(screen.getAllByRole("group")).toHaveLength(1);
  });

  it("says when nothing is found, in the region that was there before", () => {
    vi.useFakeTimers();
    render(picker());
    const region = screen.getByRole("status");
    fireEvent.change(search(), { target: { value: "zzz" } });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getAllByRole("status")).toEqual([region]);
    expect(region).toHaveTextContent("Nothing found");
    expect(screen.queryAllByRole("option")).toEqual([]);
    vi.useRealTimers();
  });

  it("finds by name or group, without accents, and empties the search with Escape", async () => {
    render(picker());
    await userEvent.type(search(), "malmo");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    fireEvent.change(search(), { target: { value: "norway" } });
    expect(option(/Oslo/)).toBeInTheDocument();
    fireEvent.change(search(), { target: { value: "xyz" } });
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
    type("Enter");
    type("Escape");
    expect(screen.getAllByRole("option")).toHaveLength(4);
    expect(change).not.toHaveBeenCalled();
  });

  it("stops at the limit by mouse and by key, and says why", () => {
    vi.useFakeTimers();
    render(picker({ max: 2, defaultValue: ["se", "go"] }));
    expect(screen.getByText("2 at most")).toBeInTheDocument();
    expect(option(/Oslo/)).toHaveAttribute("aria-disabled", "true");
    expect(option(/Oslo/)).toHaveAccessibleDescription("2 at most");
    expect(option(/Stockholm/)).not.toHaveAttribute("aria-disabled");
    fireEvent.click(option(/Oslo/));
    type("PageDown");
    type("Enter");
    expect(change).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getAllByRole("status").map((one) => one.textContent)).toContain("2 at most");
    fireEvent.click(option(/Stockholm/));
    expect(option(/Oslo/)).not.toHaveAttribute("aria-disabled");
    vi.useRealTimers();
  });

  it("shows only one, by button and by Shift with Enter, and goes back", () => {
    render(picker({ defaultValue: ["se", "go"] }));
    const back = () => screen.getByRole("button", { name: "Back to the first choice" });
    expect(back()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(screen.getByRole("button", { name: "Only this one: Gothenburg" }));
    expect(selected()).toEqual(["Gothenburg"]);
    expect(screen.queryByRole("button", { name: "Only this one: Gothenburg" })).toBeNull();
    fireEvent.click(back());
    expect(selected()).toEqual(["Stockholm", "Gothenburg"]);
    type("PageDown");
    type("Enter", { shiftKey: true });
    expect(change).toHaveBeenLastCalledWith(["os"]);
  });

  it("goes back to start rather than to defaultValue, and has no button without either", () => {
    const { unmount } = render(picker({ defaultValue: ["se"], start: ["os"] }));
    fireEvent.click(screen.getByRole("button", { name: "Back to the first choice" }));
    expect(selected()).toEqual(["Oslo"]);
    unmount();
    render(picker());
    expect(screen.queryByRole("button", { name: "Back to the first choice" })).toBeNull();
  });

  it("begins with start when nothing else is given", () => {
    render(picker({ start: ["os"] }));
    expect(chips()).toEqual(["os"]);
  });

  it("keeps the colour of a series while others come and go", () => {
    render(picker({ defaultValue: ["se", "go", "os"] }));
    const [first, second, third] = [colorOf("se"), colorOf("go"), colorOf("os")];
    expect(new Set([first, second, third]).size).toBe(3);
    fireEvent.click(screen.getByRole("button", { name: "Remove Gothenburg" }));
    expect([colorOf("se"), colorOf("os")]).toEqual([first, third]);
    fireEvent.click(option(/Malmö/));
    expect(colorOf("ma")).toBe(second);
  });

  it("hands the same colours to the app, and a series gets its own back", () => {
    const { result, rerender } = renderHook((ids: string[]) => useSeriesColors(ids), {
      initialProps: ["a", "b", "c"],
    });
    const { a, b, c } = result.current;
    rerender(["c", "a"]);
    expect(result.current).toEqual({ a, c });
    rerender(["c", "a", "b"]);
    expect(result.current).toEqual({ a, b, c });
    rerender(["c"]);
    rerender(["c", "d"]);
    expect(result.current.d).toBe(a);
    rerender(["c", "d", "a"]);
    expect(result.current.a).toBe(b);
    // Another one for another: as many as before, and the new one has its colour.
    rerender(["c", "d", "e"]);
    expect(Object.keys(result.current)).toEqual(["c", "d", "e"]);
    // What it had comes back with it, though a lower colour is free.
    rerender([]);
    rerender(["d"]);
    expect(result.current.d).toBe(a);
  });

  it("takes a series' own colour before one of ours", () => {
    render(picker({ series: [{ id: "x", label: "X", color: "red" }], defaultValue: ["x"] }));
    expect(colorOf("x")).toBe("red");
  });

  it("hands the focus to the search when the chosen row goes, by press or with its data", async () => {
    const { rerender } = render(picker({ value: ["se", "os"] }));
    act(() => screen.getByRole("button", { name: "Remove Oslo" }).focus());
    rerender(picker({ value: ["se"] }));
    await act(() => Promise.resolve());
    expect(document.activeElement).toBe(search());
    act(() => screen.getByRole("button", { name: "Remove Stockholm" }).focus());
    rerender(picker({ value: ["se"], series: series.slice(1) }));
    expect(document.activeElement).toBe(search());
  });

  it("keeps what is chosen but not offered now, and counts only what it offers", () => {
    render(picker({ defaultValue: ["gone", "se"], max: 2 }));
    expect(chips()).toEqual(["se"]);
    fireEvent.click(option(/Oslo/));
    expect(change).toHaveBeenLastCalledWith(["gone", "se", "os"]);
  });

  it("lets the other lines be pale or hidden when the app listens", () => {
    const rest = vi.fn();
    const { rerender } = render(picker());
    expect(screen.queryByRole("radio")).toBeNull();
    rerender(picker({ onRestChange: rest }));
    expect(screen.getByRole("radio", { name: "Pale" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Hidden" }));
    expect(rest.mock.lastCall?.[0]).toBe("hidden");
  });

  it("draws only some rows of 200 series, also after a letter", () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ id: `s${i}`, label: `Series ${i}` }));
    render(picker({ series: many }));
    expect(screen.getAllByRole("option").length).toBeLessThan(40);
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-setsize", "200");
    fireEvent.change(search(), { target: { value: "s" } });
    expect(screen.getAllByRole("option").length).toBeLessThan(40);
  });

  it("can't be changed while disabled, and keeps the focus in the search", () => {
    const { rerender } = render(picker());
    act(() => search().focus());
    rerender(picker({ disabled: true }));
    expect(document.activeElement).toBe(search());
    expect(search()).toBeEnabled();
    expect(search()).toHaveAttribute("aria-disabled", "true");
    expect(search()).toHaveAttribute("readonly");
    for (const one of screen.getAllByRole("option")) {
      expect(one).toHaveAttribute("aria-disabled", "true");
      // Not for the limit, so it isn't given as the reason.
      expect(one).not.toHaveAccessibleDescription();
    }
    rerender(picker({ disabled: true, value: ["se", "go"], onRestChange: vi.fn(), start: ["os"] }));
    fireEvent.click(option(/Oslo/));
    type("Enter", { shiftKey: true });
    fireEvent.click(screen.getByRole("button", { name: "Only this one: Stockholm" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove Stockholm" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to the first choice" }));
    expect(change).not.toHaveBeenCalled();
  });

  it("stands behind a button that says how many are chosen, in the reader's digits", async () => {
    render(picker({ variant: "popover", defaultValue: ["se"], locale: "ar-EG" }));
    await userEvent.click(screen.getByRole("button", { name: "Series: ١ chosen" }));
    expect(await screen.findByRole("dialog", { name: "Series" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(hover).toHaveBeenLastCalledWith(null);
  });

  it("keeps the focus on its button when it is switched off while its popup is open", async () => {
    const { rerender } = render(picker({ variant: "popover" }));
    await userEvent.click(screen.getByRole("button", { name: "Series: 0 chosen" }));
    await waitFor(() => expect(document.activeElement).toBe(search()));
    rerender(picker({ variant: "popover", disabled: true }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const button = screen.getByRole("button", { name: "Series: 0 chosen" });
    expect(document.activeElement).toBe(button);
    await userEvent.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders on a server and has no axe violations", async () => {
    expect(renderToString(picker({ defaultValue: ["se"] }))).toContain("Stockholm");
    render(picker({ defaultValue: ["se"], max: 1, onRestChange: vi.fn() }));
    await expectNoA11yViolations(document.body);
  });
});
