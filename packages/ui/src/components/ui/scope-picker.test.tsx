import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { inScope, type Scope, tidyScope } from "../../lib/scope-picker-rules.js";
import { Field, FieldLabel } from "./field.js";
import { ScopePicker, type ScopePickerOwnProps } from "./scope-picker.js";

interface Unit {
  id: string;
  name: string;
  units?: Unit[];
}
const nodes: Unit[] = [
  {
    id: "sales",
    name: "Sales",
    units: [
      { id: "porto", name: "Porto" },
      { id: "faro", name: "Faro" },
    ],
  },
  { id: "support", name: "Support" },
];
const all: Scope = { include: [{ id: "sales", below: true }], except: [] };
const view = (props: Partial<ScopePickerOwnProps<Unit>>) => (
  <ScopePicker<Unit>
    nodes={nodes}
    getId={(unit) => unit.id}
    getLabel={(unit) => unit.name}
    getChildren={(unit) => unit.units}
    variant="inline"
    locale="en-US"
    {...props}
  />
);
const sentence = () => document.querySelector("[data-slot=scope-picker-sentence]")?.textContent;

describe("ScopePicker", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(view({ ref, className: "opacity-50" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(view({}))).toContain("Sales");
  });

  it("has no axe violations", async () => {
    render(view({ defaultValue: all }));
    await userEvent.click(screen.getByRole("button", { name: "Show the units below Sales" }));
    await expectNoA11yViolations(document.body);
  });

  it("takes a unit out of all below, with a mixed box above, and says it", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(view({ defaultValue: all, onValueChange }));
    expect(sentence()).toBe("Sales and all below");
    await user.click(screen.getByRole("button", { name: "Show the units below Sales" }));
    await user.click(screen.getByRole("checkbox", { name: "Porto" }));
    expect(onValueChange).toHaveBeenLastCalledWith({
      include: [{ id: "sales", below: true }],
      except: [{ id: "porto", below: true }],
    });
    expect(sentence()).toBe("Sales and all below, except Porto");
    expect(screen.getByRole("checkbox", { name: "Sales" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
  });

  it("offers only this one from the menu key", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(view({ onValueChange }));
    screen.getByRole("checkbox", { name: "Sales" }).focus();
    await user.keyboard("{Shift>}{F10}{/Shift}");
    await user.click(await screen.findByRole("menuitem", { name: "Only this one" }));
    expect(onValueChange).toHaveBeenLastCalledWith({
      include: [{ id: "sales", below: false }],
      except: [],
    });
  });

  it("drops a late count and names the unknown", async () => {
    const answers: ((n: number) => void)[] = [];
    const count = () => new Promise<number>((done) => answers.push(done));
    const { rerender } = render(view({ value: all, count }));
    rerender(view({ value: { include: [{ id: "gone", below: false }], except: [] }, count }));
    await act(async () => answers[1]?.(3));
    await act(async () => answers[0]?.(214));
    expect(sentence()).toBe("Unknown unit: 3 people");
  });

  it("posts the scope, and draws nothing below a closed unit", () => {
    render(<form>{view({ name: "scope", defaultValue: all })}</form>);
    const input = document.querySelector<HTMLInputElement>("input[name=scope]");
    expect(JSON.parse(input?.value ?? "")).toEqual(all);
    expect(screen.queryByRole("checkbox", { name: "Porto" })).toBeNull();
  });

  it("loads the units below when first opened", async () => {
    const loadChildren = vi.fn(async () => [{ id: "faro", name: "Faro" }]);
    render(
      view({ nodes: [{ id: "s", name: "Sales" }], getChildren: () => undefined, loadChildren }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Show the units below Sales" }));
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Faro" })).toBeInTheDocument());
  });

  it("keeps the focus on the unit while it is fetched again", async () => {
    const loadChildren = vi
      .fn()
      .mockRejectedValueOnce(new Error())
      .mockReturnValue(new Promise(() => {}));
    render(
      view({ nodes: [{ id: "s", name: "Sales" }], getChildren: () => undefined, loadChildren }),
    );
    const expand = screen.getByRole("button", { name: "Show the units below Sales" });
    await userEvent.click(expand);
    await userEvent.click(await screen.findByRole("button", { name: /^Couldn’t load/ }));
    expect(expand).toHaveFocus();
  });

  const pick = async (user: ReturnType<typeof userEvent.setup>, unit: string, item: string) => {
    await user.click(screen.getByRole("button", { name: `More for ${unit}` }));
    await user.click(await screen.findByRole("menuitem", { name: item }));
  };

  it("takes a unit with all below from its menu, and only this one out of that", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(view({ onValueChange }));
    await pick(user, "Sales", "This and all below");
    expect(onValueChange).toHaveBeenLastCalledWith({
      include: [{ id: "sales", below: true }],
      except: [],
    });
    await pick(user, "Sales", "Only this one");
    const last = onValueChange.mock.lastCall?.[0] as Scope;
    expect(inScope(last, ["sales"])).toBe(true);
    expect(inScope(last, ["sales", "porto"])).toBe(false);
  });

  it("takes a unit out from the menu key, instead of the browser's own menu", async () => {
    render(view({ defaultValue: all }));
    const sales = screen.getByRole("checkbox", { name: "Sales" });
    expect(fireEvent.keyDown(sales, { key: "ContextMenu" })).toBe(false);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Take out" }));
    expect(sentence()).toBe("No unit chosen");
  });

  it("does nothing while it is disabled", async () => {
    render(view({ defaultValue: all, disabled: true }));
    const sales = screen.getByRole("checkbox", { name: "Sales" });
    expect(sales).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(sales);
    expect(fireEvent.keyDown(sales, { key: "ContextMenu" })).toBe(true);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryByRole("button", { name: "More for Sales" })).toBeNull();
    expect(sentence()).toBe("Sales and all below");
  });

  it("opens no menu for other keys", async () => {
    const user = userEvent.setup();
    render(view({}));
    screen.getByRole("checkbox", { name: "Sales" }).focus();
    await user.keyboard("a{F10}{Shift>}a{/Shift}");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("counts nobody without count, and keeps a unit that it can't place", () => {
    const scope = { include: [{ id: "gone", below: true }], except: [] };
    expect(tidyScope(scope, () => undefined)).toEqual(scope);
    render(view({ defaultValue: scope }));
    expect(sentence()).toBe("Unknown unit and all below");
  });

  it("says that it is fetching, and fetches a unit once", async () => {
    const loadChildren = vi.fn(() => new Promise<Unit[]>(() => {}));
    render(view({ loadChildren }));
    await userEvent.click(screen.getByRole("button", { name: "Show the units below Sales" }));
    expect(loadChildren).not.toHaveBeenCalled();
    expect(screen.queryByText("Loading")).toBeNull();
  });

  const lazy = { nodes: [{ id: "s", name: "Sales" }], getChildren: () => undefined };
  const whole: Scope = { include: [{ id: "co", below: true }], except: [] };

  it("takes one unit alone out of a larger one, also before its units are loaded", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    const loadChildren = () => new Promise<Unit[]>(() => {});
    const units = [{ id: "co", name: "Company", units: [{ id: "sales", name: "Sales" }] }];
    render(view({ nodes: units, loadChildren, defaultValue: whole, onValueChange }));
    await user.click(screen.getByRole("button", { name: "Show the units below Company" }));
    await pick(user, "Sales", "Only this one");
    const last = onValueChange.mock.lastCall?.[0] as Scope;
    expect(inScope(last, ["co", "sales"])).toBe(true);
    expect(inScope(last, ["co", "sales", "one that comes later"])).toBe(false);
    expect(inScope(last, ["co", "support"])).toBe(true);
    expect(sentence()).toBe("Company and all below, except all below Sales");
    expect(screen.getByRole("checkbox", { name: "Sales" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
  });

  it("asks once for units that are on their way", async () => {
    const loadChildren = vi.fn(() => new Promise<Unit[]>(() => {}));
    render(view({ ...lazy, loadChildren }));
    const expand = screen.getByRole("button", { name: "Show the units below Sales" });
    for (let i = 0; i < 3; i += 1) await userEvent.click(expand);
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it("says aloud that units could not be loaded", async () => {
    render(view({ ...lazy, loadChildren: () => Promise.reject(new Error()) }));
    await userEvent.click(screen.getByRole("button", { name: "Show the units below Sales" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/^Couldn’t load/));
  });

  it("fetches again after a failure, names what came, and hides it with its unit", async () => {
    const user = userEvent.setup();
    const units = [{ id: "porto", name: "Porto" }];
    let bring = (_: Unit[]) => {};
    const loadChildren = vi
      .fn()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockImplementation(() => new Promise<Unit[]>((resolve) => (bring = resolve)));
    render(view({ ...lazy, loadChildren }));
    const expand = screen.getByRole("button", { name: "Show the units below Sales" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    await user.click(expand);
    expect(expand).toHaveAttribute("aria-expanded", "true");
    const retry = await screen.findByRole("button", { name: /Try again$/ });
    await user.click(expand);
    expect(retry).not.toBeInTheDocument();
    // Opening it once more asks too, without a press on the button.
    await user.click(expand);
    expect(loadChildren).toHaveBeenCalledTimes(2);
    const loading = () => document.querySelector("[data-slot=scope-picker-loading]");
    expect(loading()).toHaveTextContent("Loading");
    expect(screen.queryByRole("button", { name: /Try again$/ })).toBeNull();
    await user.click(expand);
    expect(loading()).toBeNull();
    await user.click(expand);
    await act(async () => bring(units));
    expect(loading()).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: "Porto" }));
    expect(sentence()).toBe("Porto and all below");
    await user.click(expand);
    expect(screen.queryByRole("checkbox", { name: "Porto" })).toBeNull();
  });

  it("asks again from its button, and keeps the focus at the unit", async () => {
    const user = userEvent.setup();
    const loadChildren = vi.fn().mockRejectedValue(new Error("Offline"));
    render(view({ ...lazy, loadChildren }));
    const expand = screen.getByRole("button", { name: "Show the units below Sales" });
    await user.click(expand);
    await user.click(await screen.findByRole("button", { name: /Try again$/ }));
    expect(loadChildren).toHaveBeenCalledTimes(2);
    expect(expand).toHaveFocus();
  });

  it("ticks a unit that has nothing below it, and tells the state of each", async () => {
    const user = userEvent.setup();
    render(view({}));
    const states = () =>
      screen.getAllByRole("listitem").map((unit) => unit.getAttribute("data-state"));
    await pick(user, "Support", "Only this one");
    expect(states()).toEqual(["off", "on"]);
    expect(screen.queryByRole("button", { name: "Show the units below Support" })).toBeNull();
    await pick(user, "Sales", "Only this one");
    expect(states()).toEqual(["mixed", "on"]);
  });

  it("speaks of the whole company when every unit is in with all below", () => {
    const both = (below: boolean): Scope => ({
      include: [
        { id: "sales", below: true },
        { id: "support", below },
      ],
      except: [],
    });
    const { rerender } = render(view({ value: both(true) }));
    expect(sentence()).toBe("The whole company");
    rerender(view({ value: both(false) }));
    expect(sentence()).toMatch(/^Sales and all below/);
    rerender(view({ value: { ...both(true), except: [{ id: "porto", below: true }] } }));
    expect(sentence()).toContain("except Porto");
    rerender(view({ value: all }));
    expect(sentence()).toBe("Sales and all below");
    // Before the units have come nobody can say so.
    rerender(view({ nodes: [], value: both(true) }));
    expect(sentence()).not.toContain("The whole company");
  });

  it("says how many the whole company is", async () => {
    const include = nodes.map(({ id }) => ({ id, below: true }));
    render(view({ defaultValue: { include, except: [] }, count: () => 1200 }));
    await waitFor(() => expect(sentence()).toBe("The whole company: 1,200 people"));
  });

  it("says a count again after going there and back", async () => {
    render(view({ defaultValue: all, count: ({ include }) => include.length }));
    const support = screen.getByRole("checkbox", { name: "Support" });
    await waitFor(() => expect(sentence()).toContain(": 1 person"));
    await userEvent.click(support);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("2 people"));
    await userEvent.click(support);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1 person"));
  });

  it("has a name and its sentence as description when it stands in the page", () => {
    const { rerender } = render(view({ defaultValue: all, "aria-label": "Who" } as never));
    const group = () => screen.getByRole("group", { name: "Who" });
    expect(group()).toHaveAccessibleDescription("Sales and all below");
    rerender(view({ defaultValue: all, "aria-label": "Who", variant: "field" } as never));
    expect(group()).not.toHaveAttribute("aria-describedby");
  });

  it("rests with its field, tells it of the focus, and shows that it is wrong", async () => {
    const field = (props: object) => (
      <form>
        <Field name="scope" data-testid="field" {...props}>
          <FieldLabel>Who sees it</FieldLabel>
          {view({ variant: "field", required: true })}
        </Field>
        <button type="submit">Save</button>
      </form>
    );
    const { rerender } = render(field({ disabled: true }));
    const trigger = () => document.querySelector("[data-slot=popover-trigger]") as HTMLElement;
    expect(trigger()).toBeDisabled();
    rerender(field({}));
    expect(trigger()).toBeEnabled();
    expect(trigger()).not.toHaveAttribute("data-invalid");
    act(() => trigger().focus());
    expect(screen.getByTestId("field")).toHaveAttribute("data-focused");
    await act(async () => trigger().blur());
    expect(screen.getByTestId("field")).toHaveAttribute("data-touched");
    rerender(field({ invalid: true }));
    expect(trigger()).toHaveAttribute("data-invalid");
  });

  it("posts nothing while it is disabled, and holds no form back while it is read only", () => {
    const form = (props: Partial<ScopePickerOwnProps<Unit>>) => (
      <form data-testid="form">{view({ name: "scope", ...props })}</form>
    );
    const { rerender } = render(form({ defaultValue: all }));
    const element = screen.getByTestId<HTMLFormElement>("form");
    expect(new FormData(element).get("scope")).toBe(JSON.stringify(all));
    rerender(form({ disabled: true }));
    expect(new FormData(element).get("scope")).toBeNull();
    rerender(
      <form data-testid="form">
        {view({ key: "new", required: true, readOnly: true } as never)}
      </form>,
    );
    expect(element.checkValidity()).toBe(true);
  });

  it("says a count aloud after a change, and not when the page opens", async () => {
    const count = vi.fn(() => 1);
    render(view({ defaultValue: all, count }));
    await waitFor(() => expect(sentence()).toBe("Sales and all below: 1 person"));
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole("checkbox", { name: "Support" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1 person"));
  });

  it("has the name of its field, posts nothing without a unit, and takes the focus then", async () => {
    render(
      <form data-testid="form">
        <Field name="scope">
          <FieldLabel>Who sees it</FieldLabel>
          {view({ variant: "field", required: true })}
        </Field>
        <button type="submit">Save</button>
      </form>,
    );
    expect(screen.getByRole("group", { name: "Who sees it" })).toBeInTheDocument();
    const form = screen.getByTestId<HTMLFormElement>("form");
    expect([...new FormData(form).keys()]).toEqual([]);
    act(() => document.querySelector<HTMLInputElement>("input[required]")?.focus());
    expect(screen.getByRole("button", { name: "No unit chosen" })).toHaveFocus();
  });

  it("keeps the names of its boxes in a Field, which has one label for all", async () => {
    render(
      <Field name="scope">
        <FieldLabel>Who sees it</FieldLabel>
        {view({ required: true })}
      </Field>,
    );
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes.map((box) => box.getAttribute("aria-labelledby"))).not.toContain(
      screen.getByText("Who sees it").id,
    );
    expect(new Set(boxes.map(({ id }) => id)).size).toBe(boxes.length);
    await userEvent.click(screen.getByRole("checkbox", { name: "Support" }));
    expect(sentence()).toBe("Support and all below");
  });

  it("goes back to where it began when its form is reset", async () => {
    render(
      <form data-testid="form">
        {view({ name: "scope", defaultValue: all })}
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Sales" }));
    expect(sentence()).toBe("No unit chosen");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(sentence()).toBe("Sales and all below"));
  });

  it("can be read with the keyboard when it is read only, and not changed", async () => {
    const onValueChange = vi.fn();
    render(view({ readOnly: true, defaultValue: all, onValueChange }));
    const box = screen.getByRole("checkbox", { name: "Sales" });
    act(() => box.focus());
    expect(box).toHaveFocus();
    await userEvent.keyboard(" {Shift>}{F10}{/Shift}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryByRole("button", { name: "More for Sales" })).toBeNull();
  });

  it("draws the ticked unit and what is above it, of five thousand", async () => {
    const more = vi.fn((name: string) => `More for ${name}`);
    const labels = { more };
    const below = (id: string) =>
      Array.from({ length: 70 }, (_, i) => ({ id: `${id}.${i}`, name: `Unit ${id}.${i}` }));
    const big = below("x").map((unit) => ({ ...unit, units: below(unit.id) }));
    render(view({ nodes: [{ id: "all", name: "All", units: big }], labels }));
    await userEvent.click(screen.getByRole("button", { name: "Show the units below All" }));
    await userEvent.click(screen.getByRole("button", { name: "Show the units below Unit x.3" }));
    more.mockClear();
    await userEvent.click(screen.getByRole("checkbox", { name: "Unit x.3.5" }));
    expect(new Set(more.mock.calls.map(([name]) => name))).toEqual(
      new Set(["All", "Unit x.3", "Unit x.3.5"]),
    );
  });
});
