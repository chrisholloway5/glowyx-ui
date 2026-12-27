import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerResize } from "../../../test/observers.js";
import { type ChartOption, ChartOptions, type ChartOptionsProps } from "./chart-options.js";

const options: ChartOption[] = [
  {
    id: "period",
    label: "Period",
    kind: "period",
    priority: 3,
    choices: [
      { value: "7d", label: "7 days" },
      { value: "90d", label: "90 days" },
    ],
  },
  {
    id: "by",
    label: "By",
    kind: "choice",
    priority: 2,
    choices: [
      { value: "day", label: "Day" },
      { value: "hour", label: "Hour", disabled: "By hour only up to 7 days" },
      { value: "week", label: "Week" },
    ],
  },
  { id: "compare", label: "Compare", kind: "toggle", priority: 1 },
  {
    id: "view",
    label: "Show as",
    kind: "view",
    choices: [
      { value: "bars", label: "Bars", icon: <svg /> },
      { value: "table", label: "Table" },
    ],
  },
];
const change = vi.fn();
const bar = (props: Partial<ChartOptionsProps> & { ref?: Ref<HTMLElement> } = {}) => (
  <ChartOptions options={options} label="Sales" locale="en-US" onValueChange={change} {...props} />
);
const radio = (name: string) => screen.getByRole("radio", { name });
const reset = () => screen.getByRole("button", { name: "Back to normal" });
const root = () => document.querySelector('[data-slot="chart-options"]') as HTMLElement;

/** jsdom lays nothing out, but it knows a width that is set: 100px an option, 50px the button. */
let sheet: HTMLStyleElement;
beforeEach(() => {
  change.mockClear();
  sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent =
    "[data-slot=overflow-list]{column-gap:10px;width:900px}" +
    "[data-slot=overflow-list-item]{width:100px}[data-slot=overflow-list-more]{width:50px}";
});
afterEach(() => sheet.remove());

const narrow = async (px: number) => {
  const list = document.querySelector<HTMLElement>('[data-slot="overflow-list"]');
  await act(async () => {
    if (list) list.style.width = `${px}px`;
    triggerResize(list as Element);
    await new Promise((done) => setTimeout(done, 40));
  });
};
const hidden = () =>
  [...document.querySelectorAll('[data-slot="overflow-list-item"]')]
    .filter((cell) => getComputedStyle(cell).visibility === "hidden")
    .map((cell) => cell.querySelector("[data-option]")?.getAttribute("data-option") ?? "reset");

describe("ChartOptions", () => {
  it("names a group after the chart, and each control after its option", () => {
    render(bar());
    expect(screen.getByRole("group", { name: "Options of Sales" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Period" })).toHaveTextContent("7 days");
    expect(screen.getByRole("radiogroup", { name: "By" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Compare" })).not.toBeChecked();
    expect(radio("Bars")).toBeChecked();
  });

  it("takes the app's name, class, ref and words", () => {
    const ref = createRef<HTMLElement>();
    render(bar({ ref, className: "opacity-50", label: undefined, labels: { reset: "Zurück" } }));
    expect(ref.current).toBe(screen.getByRole("group", { name: "Chart options" }));
    expect(ref.current).toHaveClass("opacity-50");
    expect(screen.getByRole("button", { name: "Zurück" })).toBeInTheDocument();
  });

  it("hands over every value and the id of what changed", () => {
    render(bar());
    fireEvent.click(radio("Week"));
    expect(change).toHaveBeenLastCalledWith(
      { period: "7d", by: "week", compare: false, view: "bars" },
      { id: "by" },
    );
    fireEvent.click(screen.getByRole("switch", { name: "Compare" }));
    expect(change.mock.lastCall?.[0]).toMatchObject({ by: "week", compare: true });
    fireEvent.click(radio("Table"));
    expect(change.mock.lastCall?.[1]).toEqual({ id: "view" });
    expect(radio("Table")).toBeChecked();
  });

  it("chooses from a list by key", async () => {
    render(bar());
    screen.getByRole("combobox", { name: "Period" }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.click(await screen.findByRole("option", { name: "90 days" }));
    expect(change).toHaveBeenLastCalledWith(expect.objectContaining({ period: "90d" }), {
      id: "period",
    });
  });

  it("reads why a choice can't be taken, and doesn't take it", () => {
    render(bar());
    expect(screen.getByRole("radiogroup", { name: "By" })).toHaveAccessibleDescription(
      "By hour only up to 7 days",
    );
    fireEvent.click(radio("Hour"));
    expect(change).not.toHaveBeenCalled();
  });

  it("says the reason inside a list too", async () => {
    render(
      bar({
        options: [
          {
            id: "split",
            label: "Split by",
            kind: "period",
            choices: [
              { value: "a", label: "Area", disabled: "No areas yet" },
              { value: "c", label: "Country" },
            ],
          },
        ],
      }),
    );
    // What can't be taken isn't begun with either.
    expect(screen.getByRole("combobox", { name: "Split by" })).toHaveTextContent("Country");
    await userEvent.click(screen.getByRole("combobox", { name: "Split by" }));
    expect(await screen.findByRole("option", { name: /Area.*No areas yet/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("counts only what differs from the defaults, and goes back to them", () => {
    render(bar({ defaults: { by: "week" } }));
    // "by" begins on the defaults, so nothing differs.
    expect(radio("Week")).toBeChecked();
    expect(reset()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(reset());
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(radio("Day"));
    reset().focus();
    fireEvent.click(reset());
    expect(change).toHaveBeenLastCalledWith(
      { period: "7d", by: "week", compare: false, view: "bars" },
      { id: null },
    );
    expect(document.activeElement).toBe(reset());
  });

  it("turns a toggle by its name too", () => {
    render(bar());
    fireEvent.click(screen.getByText("Compare"));
    expect(change.mock.lastCall?.[0]).toMatchObject({ compare: true });
    expect(change).toHaveBeenCalledTimes(1);
  });

  it("keeps the values of options that it doesn't offer just now", () => {
    render(bar({ value: { by: "day", region: "eu" }, defaults: {} }));
    fireEvent.click(radio("Week"));
    const next = { period: "7d", by: "week", compare: false, view: "bars", region: "eu" };
    expect(change).toHaveBeenLastCalledWith(next, { id: "by" });
    expect(screen.queryByText(/region/)).toBeNull();
  });

  it("keeps its own values while an option is away", () => {
    const { rerender } = render(bar());
    fireEvent.click(radio("Table"));
    rerender(bar({ options: options.slice(0, 3) }));
    fireEvent.click(radio("Week"));
    rerender(bar());
    expect(radio("Table")).toBeChecked();
    expect(radio("Week")).toBeChecked();
    fireEvent.click(reset());
    expect(radio("Bars")).toBeChecked();
  });

  it("is held by its owner, and begins with defaultValue", () => {
    const { rerender } = render(bar({ value: { by: "day" } }));
    fireEvent.click(radio("Week"));
    expect(radio("Day")).toBeChecked();
    rerender(bar({ value: { by: "week" } }));
    expect(radio("Week")).toBeChecked();
    rerender(bar({ value: undefined, defaultValue: { view: "table" } }));
    expect(screen.getByRole("group", { name: "Options of Sales" })).toBeInTheDocument();
  });

  it("can't be changed while disabled", () => {
    render(bar({ disabled: true, value: { by: "week" }, defaults: {} }));
    fireEvent.click(radio("Day"));
    fireEvent.click(screen.getByRole("switch", { name: "Compare" }));
    fireEvent.click(reset());
    expect(change).not.toHaveBeenCalled();
  });

  it("folds the lowest rank into one button that says how many differ", async () => {
    render(bar({ defaults: {}, value: { by: "week", compare: true } }));
    expect(hidden()).toEqual([]);
    await narrow(300);
    // Reset goes first, then the view (rank 0) and Compare.
    expect(hidden()).toEqual(["compare", "view", "reset"]);
    const button = screen.getByRole("button", { name: "Options, 2 changed" });
    await userEvent.click(button);
    const popup = await screen.findByRole("dialog", { name: "Options of Sales" });
    expect(popup.querySelectorAll("[data-option]")).toHaveLength(2);
    expect(popup.querySelector('[data-slot="chart-options-reset"]')).not.toBeNull();
  });

  it("says Options alone when nothing differs, and writes the count in the reader's digits", async () => {
    const { rerender } = render(bar());
    await narrow(300);
    expect(screen.getByRole("button", { name: "Options" })).toBeInTheDocument();
    rerender(bar({ locale: "ar-EG", value: { by: "week" }, defaults: {} }));
    expect(screen.getByRole("button", { name: "Options, ١ changed" })).toBeInTheDocument();
  });

  it("keeps the focus when the button and its popup go because there is room again", async () => {
    render(bar());
    await narrow(300);
    await userEvent.click(screen.getByRole("button", { name: "Options" }));
    const popup = await screen.findByRole("dialog");
    act(() => popup.querySelector<HTMLElement>('[role="switch"]')?.focus());
    await narrow(900);
    await act(() => Promise.resolve());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(root().contains(document.activeElement)).toBe(true);
  });

  it("keeps the focus in the open popup when only what had it goes back to the row", async () => {
    render(bar());
    await narrow(200);
    expect(hidden()).toEqual(["by", "compare", "view", "reset"]);
    await userEvent.click(screen.getByRole("button", { name: "Options" }));
    const popup = await screen.findByRole("dialog");
    act(() => popup.querySelector<HTMLElement>('[data-option="by"] [role="radio"]')?.focus());
    await narrow(300);
    expect(popup.querySelector('[data-option="by"]')).toBeNull();
    expect(document.activeElement).toBe(popup);
  });

  it("keeps the focus when the button goes while a list of its popup is open", async () => {
    render(bar({ options: options.map((option) => ({ ...option, priority: 0 })) }));
    await narrow(60);
    await userEvent.click(screen.getByRole("button", { name: "Options" }));
    const popup = await screen.findByRole("dialog");
    act(() => popup.querySelector<HTMLElement>('[role="combobox"]')?.focus());
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(document.activeElement).toHaveAttribute("role", "option"));
    await narrow(900);
    await act(() => Promise.resolve());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(root().contains(document.activeElement)).toBe(true);
  });

  it("hands the focus to the button when a focused choice folds away", async () => {
    render(bar());
    act(() => screen.getByRole("switch", { name: "Compare" }).focus());
    await narrow(300);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Options" }));
  });

  it("renders on a server in full, and has no axe violations", async () => {
    expect(renderToString(bar())).toContain("Options of Sales");
    render(bar());
    await expectNoA11yViolations(document.body);
  });
});
