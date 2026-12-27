import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { UptimeBar, type UptimeBarItem, type UptimeBarProps } from "./uptime-bar.js";

const days = (n: number): UptimeBarItem[] =>
  Array.from({ length: n }, (_, i) => ({ id: `d${i}`, label: `Day ${i + 1}`, status: "up" }));
const some: UptimeBarItem[] = [
  { id: "a", label: "12 December", status: "up" },
  { id: "b", label: "13 December", status: "down", value: 5 },
  { id: "c", label: "14 December", status: "degraded", value: 130, note: "slow uploads" },
];
const bar = (props: Partial<UptimeBarProps> = {}) => (
  <UptimeBar label="Uploads" items={some} locale="en-US" {...props} />
);
/** With a share that the page writes, on the server and once more in the browser. */
const Shared = () =>
  bar({ uptimeText: `${new Intl.NumberFormat("en-US").format(99.98)}% in 90 days` });
const all = (slot: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot=uptime-bar-${slot}]`));
const slider = () => screen.getByRole("slider", { name: "Uploads" });

/** The width that the plot says it has: jsdom lays nothing out. */
const wide = (width: number) =>
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width);
afterEach(() => vi.restoreAllMocks());

describe("UptimeBar", () => {
  it.each([
    [300, 30],
    [500, 60],
    [900, 90],
  ])("at %ipx the keys reach the newest %i bars and no hidden one", (width, count) => {
    wide(width);
    render(bar({ items: days(100) }));
    expect(slider()).toHaveAttribute("max", String(count - 1));
    fireEvent.focus(slider());
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(slider()).toHaveAttribute("aria-valuetext", `Day ${101 - count}: Up`);
  });

  it("hides the oldest bars by container query, and says as many days at the start", () => {
    render(bar({ items: days(100) }));
    const bars = all("bar");
    expect(bars).toHaveLength(90);
    const shown = (hidden: string) => bars.filter((b) => !b.className.includes(hidden)).length;
    expect(bars.filter((b) => !/@max-(md|2xl):hidden/.test(b.className))).toHaveLength(30);
    expect(shown("@max-2xl:hidden")).toBe(60);
    expect(all("start-sm")[0]).toHaveTextContent("30 days ago");
    expect(all("start-md")[0]).toHaveTextContent("60 days ago");
    expect(all("start-lg")[0]).toHaveTextContent("90 days ago");
  });

  it("says no more days than there are", () => {
    render(bar());
    expect(all("start-sm")[0]).toHaveTextContent("3 days ago");
  });

  it("gives each state its own shape, and leaves none hollow", () => {
    const states = ["up", "degraded", "down", "maintenance", "none"] as const;
    render(bar({ items: states.map((status) => ({ id: status, label: status, status })) }));
    const shape = (b: HTMLElement) =>
      Array.from(b.children, (part) =>
        part.className.replace(/(^| )(forced-colors:)?bg-\S+/g, ""),
      ).join("|");
    expect(new Set(all("bar").map(shape)).size).toBe(5);
    const none = all("bar")[4]?.firstElementChild;
    expect(none?.className).toContain("border");
    expect(none?.className).not.toMatch(/bg-/);
    expect(all("bar")[0]?.className).not.toContain("min-w-[3px]");
    expect(all("bar")[2]?.className).toContain("min-w-[3px]");
  });

  it("says day, status, time and note", () => {
    render(bar());
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "14 December: Degraded, 2 hours 10 minutes, slow uploads",
    );
    expect(screen.getByRole("figure", { name: "Uploads" })).toHaveAccessibleDescription(
      "3 in all: 1 Up, 1 Degraded, 1 Down.",
    );
    expect(screen.getByRole("table")).toHaveTextContent("13 DecemberDown5 minutes");
  });

  it("takes words and a format of your own", () => {
    render(
      bar({
        format: { style: "unit", unit: "millisecond" },
        statusLabels: { degraded: "Slow" },
        endLabel: "Now",
        uptimeText: "99.9 % uptime",
      }),
    );
    expect(slider()).toHaveAttribute("aria-valuetext", "14 December: Slow, 130 ms, slow uploads");
    expect(all("uptime")[0]).toHaveTextContent("99.9 % uptime");
    expect(all("end-label")[0]).toHaveTextContent("Now");
  });

  it("picks a bar with Enter and with the button, and lets go of it", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(bar({ onValueChange: change }));
    await user.tab();
    await user.keyboard("{Enter}");
    expect(change).toHaveBeenLastCalledWith("c");
    await user.click(screen.getByRole("button", { name: "Deselect 14 December" }));
    expect(change).toHaveBeenLastCalledWith(null);
  });

  it("hangs no listener on a bar, however many there are", () => {
    const add = vi.spyOn(EventTarget.prototype, "addEventListener");
    const { unmount } = render(bar({ items: days(90) }));
    const onBars = () =>
      add.mock.contexts.filter((on) => (on as HTMLElement).dataset?.slot === "uptime-bar-bar");
    expect(onBars()).toHaveLength(0);
    unmount();
  });

  it("is empty or loading in a box that keeps a height", () => {
    const { rerender } = render(bar({ items: [] }));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByText("No data")).toHaveClass("min-h-16");
    rerender(bar({ items: [], loading: true }));
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
  });

  it("merges className last, forwards ref, and renders on a server", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(bar({ ref, className: "opacity-50" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(renderToString(bar())).toContain("uptime-bar");
  });

  it("writes for a German reader once the page has hydrated, without a complaint", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    const chart = <UptimeBar label="Uploads" items={some} />;
    container.innerHTML = renderToString(chart);
    const Numbers = Intl.NumberFormat;
    // A call with no locale formats in German, as a visitor's browser would.
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      class extends Numbers {
        constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
          super(locales ?? "de-DE", options);
        }
      },
    );
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, chart);
    });
    expect(complaint).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("2 Stunden");
    vi.restoreAllMocks();
    container.remove();
  });

  it("says nothing of a browser that writes numbers in other words than the server", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => container.remove());
    const chart = <Shared />;
    container.innerHTML = renderToString(chart);
    const Numbers = Intl.NumberFormat;
    // As if its language data were of another version: other words for the same locale.
    vi.spyOn(Intl, "NumberFormat").mockImplementation(
      class extends Numbers {
        constructor(_: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
          super("ar-EG", options);
        }
      },
    );
    onTestFinished(() => void vi.restoreAllMocks());
    const complaint = vi.fn();
    vi.spyOn(console, "error").mockImplementation(complaint);
    await act(async () => {
      // React 19 tells of a text that differs here, not in the console.
      hydrateRoot(container, chart, { onRecoverableError: complaint });
    });
    expect(complaint).not.toHaveBeenCalled();
  });

  it("writes whole hours and no time without a number", () => {
    const one = (value?: number) => [{ id: "a", label: "Day", status: "down" as const, value }];
    const { rerender } = render(bar({ items: one(120) }));
    expect(slider()).toHaveAttribute("aria-valuetext", "Day: Down, 2 hours");
    rerender(bar({ items: one(0) }));
    expect(slider()).toHaveAttribute("aria-valuetext", "Day: Down, 0 minutes");
    rerender(bar({ items: one(), format: { style: "unit", unit: "minute" } }));
    expect(slider()).toHaveAttribute("aria-valuetext", "Day: Down");
  });

  it("counts the bars in the size of the page's letters", () => {
    wide(600);
    document.documentElement.style.fontSize = "32px";
    render(bar({ items: days(100) }));
    expect(slider()).toHaveAttribute("max", "29");
    document.documentElement.style.fontSize = "";
  });

  it("shows every bar to the keys before it is measured", () => {
    render(bar({ items: days(100) }));
    expect(slider()).toHaveAttribute("max", "89");
  });

  it("marks the bar one is on and the picked one, and shows them only when there is something to say", () => {
    const { rerender } = render(bar());
    expect(all("action")).toHaveLength(0);
    expect(all("uptime")).toHaveLength(0);
    expect(document.querySelector("[data-active], [data-picked]")).toBeNull();
    fireEvent.focus(slider());
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(all("bar").map((b) => b.hasAttribute("data-active"))).toEqual([false, true, false]);
    expect(screen.getByText("13 December", { selector: "[data-slot*=tooltip] *" })).toBeVisible();
    rerender(bar({ value: "a" }));
    expect(all("bar").map((b) => b.hasAttribute("data-picked"))).toEqual([true, false, false]);
    expect(screen.getByRole("button", { name: "Select 13 December" })).toBeInTheDocument();
    expect(all("action-text")[0]).toHaveTextContent("13 December: Down, 5 minutes");
  });

  it("says what to do before anybody has been on the strip", () => {
    render(bar({ onValueChange: () => {} }));
    expect(all("action-text")[0]).toHaveTextContent("Point at a bar to select it");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the focus when new days come, and when all of them go from under the button", () => {
    const { rerender } = render(bar({ onValueChange: () => {} }));
    fireEvent.focus(slider());
    fireEvent.change(slider(), { target: { value: "1" } });
    rerender(bar({ onValueChange: () => {}, items: [...days(2), ...some] }));
    expect(slider()).toHaveAttribute("aria-valuetext", "13 December: Down, 5 minutes");
    screen.getByRole("button", { name: "Select 13 December" }).focus();
    rerender(bar({ onValueChange: () => {}, items: [] }));
    expect(screen.getByText("No data")).toHaveFocus();
  });

  it("swaps Left and Right where the page runs from the right", () => {
    const computed = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      (element) =>
        new Proxy(computed(element), {
          get: (style, name) => {
            if (name === "direction") return "rtl";
            const value = Reflect.get(style, name);
            return typeof value === "function" ? value.bind(style) : value;
          },
        }),
    );
    render(bar());
    fireEvent.focus(slider());
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(slider()).toHaveAttribute("aria-valuetext", "13 December: Down, 5 minutes");
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    expect(slider()).toHaveAttribute("aria-valuetext", expect.stringContaining("14 December"));
  });

  const tooltip = () => document.querySelector("[data-slot=chart-tooltip]");
  const on = (id: string) => {
    fireEvent.focus(slider());
    fireEvent.change(slider(), { target: { value: String(some.findIndex((s) => s.id === id)) } });
  };

  it("shows the note to the eye too", () => {
    render(bar());
    on("c");
    expect(tooltip()).toHaveTextContent("slow uploads");
  });

  it("writes a length of time that a clock has, down to the seconds", () => {
    const one = (value: number) => [{ id: "a", label: "Day", status: "down" as const, value }];
    const { rerender } = render(bar({ items: one(119.97) }));
    expect(slider()).toHaveAttribute("aria-valuetext", "Day: Down, 1 hour 59 minutes 58 seconds");
    rerender(bar({ items: one(0.05) }));
    expect(slider()).toHaveAttribute("aria-valuetext", "Day: Down, 3 seconds");
  });

  it("says one day for one bar", () => {
    render(bar({ items: days(1) }));
    expect(all("start-lg")[0]).toHaveTextContent(/^1 day ago$/);
  });

  it("counts in the reader's own digits", () => {
    render(bar({ locale: "ar-EG" }));
    expect(screen.getByRole("figure")).toHaveAccessibleDescription(/^٣ in all: ١ Up/);
    expect(all("start-lg")[0]).toHaveTextContent("٣ days ago");
  });

  it("draws a state it doesn't know as one without data", () => {
    const items = [{ id: "a", label: "Monday", status: "paused" }] as unknown as UptimeBarItem[];
    render(bar({ items }));
    expect(slider()).toHaveAttribute("aria-valuetext", "Monday: No data");
    expect(all("part")[0]?.className).toContain("border");
    expect(screen.getByRole("figure")).toHaveAccessibleDescription("1 in all: 1 No data.");
  });

  it("begins on the picked bar", () => {
    render(bar({ value: "b", onValueChange: () => {} }));
    fireEvent.focus(slider());
    expect(slider()).toHaveAttribute("aria-valuetext", "13 December: Down, 5 minutes");
  });

  it("goes the way of the page as it is now, also when that has turned round", () => {
    render(<div dir="ltr">{bar()}</div>);
    const page = document.querySelector<HTMLElement>("[dir=ltr]");
    if (page) page.dir = "rtl";
    fireEvent.focus(slider());
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(slider()).toHaveAttribute("aria-valuetext", "13 December: Down, 5 minutes");
  });

  it.each([
    ["ltr", "12 December", true],
    ["rtl", "14 December", false],
  ] as const)(
    "finds the bar under a pointer, and turns the arrows only from the right, %s",
    (dir, first, own) => {
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, 300, 32),
      );
      render(<div dir={dir}>{bar()}</div>);
      const plot = document.querySelector("[data-slot=uptime-bar-plot]") as HTMLElement;
      fireEvent.pointerMove(plot, { clientX: 10, clientY: 5, pointerType: "mouse" });
      expect(tooltip()).toHaveTextContent(first);
      expect(all("active")).toHaveLength(1);
      fireEvent.focus(slider());
      // False once the strip has taken the key for itself.
      expect(fireEvent.keyDown(slider(), { key: "ArrowRight" })).toBe(own);
      expect(fireEvent.keyDown(slider(), { key: "ArrowUp" })).toBe(true);
    },
  );

  it("picks nothing where nobody asked for it, and draws for the eye alone", () => {
    render(bar({ defaultValue: null }));
    fireEvent.focus(slider());
    fireEvent.keyDown(slider(), { key: "Enter" });
    expect(document.querySelector("[data-picked]")).toBeNull();
    expect(all("bars")[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps each text of the ends in one piece in a page from the right", () => {
    render(bar());
    for (const text of [...(all("start")[0]?.children ?? []), all("end-label")[0]?.firstChild])
      expect(text?.nodeName).toBe("BDI");
  });

  it("has no axe violations", async () => {
    render(bar({ onValueChange: () => {}, uptimeText: "99.9 % uptime" }));
    await expectNoA11yViolations(document.body);
  });
});
