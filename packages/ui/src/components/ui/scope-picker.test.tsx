import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  inScope,
  type Scope,
  ScopePicker,
  type ScopePickerOwnProps,
  tidyScope,
} from "./scope-picker.js";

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
    {...({} as Record<never, never>)}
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

  const except: Scope = {
    include: [
      { id: "a", below: true },
      { id: "c", below: false },
    ],
    except: [{ id: "b", below: true }],
  };
  it.each([
    [["a"], true],
    [["a", "x"], true],
    [["a", "b"], false],
    [["a", "b", "y"], false],
    [["a", "b", "c"], true],
    [["a", "b", "c", "d"], false],
    [["z"], false],
  ])("inScope %j is %s", (path, is) => {
    expect(inScope(except, path)).toBe(is);
  });

  it("takes out what another entry covers", () => {
    const paths: Record<string, string[]> = { a: ["a"], x: ["a", "x"] };
    const scope = {
      include: [
        { id: "a", below: true },
        { id: "x", below: true },
      ],
      except: [],
    };
    expect(tidyScope(scope, (id) => paths[id]).include).toEqual([{ id: "a", below: true }]);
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
    await userEvent.click(await screen.findByRole("button", { name: "Load again" }));
    expect(expand).toHaveFocus();
  });
});
