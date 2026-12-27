import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DryRun, type DryRunOwnProps, type DryRunPlan } from "./dry-run.js";

const plan = (counts: Partial<DryRunPlan["counts"]>, n = 3): DryRunPlan => ({
  counts: { add: 0, change: 0, remove: 0, skip: 0, ...counts },
  items: Array.from({ length: n }, (_, i) => ({
    id: String(i),
    kind: i % 2 ? "add" : "remove",
    title: `Record ${i}`,
  })),
});

const view = (props: Partial<DryRunOwnProps>) => (
  <DryRun
    plan={plan({ add: 1, remove: 2 })}
    runLabel="Run it"
    locale="en-US"
    onRun={() => {}}
    {...props}
  />
);

describe("DryRun", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(
      <DryRun ref={ref} className="opacity-50" plan={null} runLabel="Run" onRun={() => {}} />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server, and says that nothing has changed in every state", () => {
    for (const status of ["planning", "ready", "outdated", "error"] as const) {
      expect(renderToString(view({ status }))).toContain("Nothing has been changed yet");
    }
  });

  it("has no axe violations", async () => {
    render(view({ stopAt: { remove: 1 } }));
    await expectNoA11yViolations(document.body);
  });

  it("draws under 60 rows for 10,000 records", () => {
    const { container } = render(view({ plan: plan({ add: 5000, remove: 5000 }, 10_000) }));
    const rows = container.querySelectorAll("[data-slot=item]").length;
    expect(rows).toBeGreaterThan(0);
    expect(rows).toBeLessThan(60);
    // One list, not a list in each of its items.
    expect(screen.getAllByRole("list")).toHaveLength(1);
  });

  it("opens the guard at the limit and not one below", () => {
    const { rerender } = render(view({ stopAt: { remove: 3 } }));
    expect(screen.queryByRole("textbox")).toBeNull();
    rerender(view({ plan: plan({ remove: 3 }), stopAt: { remove: 3 } }));
    expect(screen.getByRole("textbox", { name: "Type 3 to go on" })).toBeInTheDocument();
  });

  it("holds for more than expected and for the share", () => {
    const { rerender } = render(view({ expected: 3 }));
    expect(screen.queryByRole("textbox")).toBeNull();
    rerender(view({ expected: 2 }));
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    rerender(view({ total: 4, stopAt: { share: 0.75 } }));
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("runs only with the number, written with or without separators", async () => {
    const onRun = vi.fn();
    const user = userEvent.setup();
    render(view({ plan: plan({ remove: 1200 }), stopAt: { remove: 10 }, onRun }));
    await user.click(screen.getByRole("button", { name: "Run it" }));
    expect(onRun).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Type 1,200 in the field to go on");
    expect(screen.getByRole("textbox")).toHaveFocus();
    await user.type(screen.getByRole("textbox"), "1200");
    await user.click(screen.getByRole("button", { name: "Run it" }));
    expect(onRun).toHaveBeenCalledTimes(1);
  });

  it("shows a refusal", async () => {
    render(view({ onRun: () => Promise.reject(new Error("Not allowed here.")) }));
    fireEvent.click(screen.getByRole("button", { name: "Run it" }));
    expect(await screen.findByText("Not allowed here.")).toBeInTheDocument();
  });

  it("cannot run an outdated plan", () => {
    render(view({ status: "outdated", onPlanAgain: () => {} }));
    expect(screen.queryByRole("button", { name: "Run it" })).toBeNull();
    expect(screen.getByRole("button", { name: "Work it out again" })).toBeInTheDocument();
  });

  it("keeps the chosen filter when more rows come", async () => {
    const user = userEvent.setup();
    const { rerender } = render(view({}));
    await user.click(screen.getByRole("radio", { name: "Add 1" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    rerender(view({ plan: plan({ add: 1, remove: 2 }, 5) }));
    expect(screen.getByRole("radio", { name: "Add 1" })).toBeChecked();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("empties the guard with a new plan", async () => {
    const user = userEvent.setup();
    const { rerender } = render(view({ stopAt: { remove: 1 } }));
    await user.type(screen.getByRole("textbox"), "2");
    rerender(view({ plan: plan({ remove: 4 }), stopAt: { remove: 1 } }));
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("empties the guard for other records in the same number, not for more of the same", async () => {
    const at = (...ids: string[]): DryRunPlan => ({
      counts: { add: 0, change: 0, remove: 3, skip: 0 },
      items: ids.map((id) => ({ id, kind: "remove", title: `Record ${id}` })),
    });
    const { rerender } = render(view({ plan: at("a"), stopAt: { remove: 1 } }));
    await userEvent.type(screen.getByRole("textbox"), "3");
    rerender(view({ plan: at("a", "b"), stopAt: { remove: 1 } }));
    expect(screen.getByRole("textbox")).toHaveValue("3");
    rerender(view({ plan: at("c"), stopAt: { remove: 1 } }));
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("doesn't take the late answer of a run for one of the plan that came meanwhile", async () => {
    let end = () => {};
    const onRun = () => new Promise<void>((done) => (end = done));
    const { rerender } = render(view({ onRun }));
    fireEvent.click(screen.getByRole("button", { name: "Run it" }));
    rerender(view({ onRun, plan: plan({ add: 5 }) }));
    await act(async () => end());
    expect(screen.queryByText("Started")).toBeNull();
    expect(screen.getByRole("button", { name: "Run it" })).toBeEnabled();
  });

  it("has no button when there is nothing to do", () => {
    render(view({ plan: plan({}, 0) }));
    expect(screen.getByText("Nothing to do: no record would change")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    const html = renderToString(
      <DryRun
        runLabel="Go"
        onRun={() => {}}
        plan={{ counts: { add: 1234, change: 0, remove: 0, skip: 0 }, items: [] }}
      />,
    );
    expect(html).toContain("Adds 1,234");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());
    // What is asked without a language comes out German, as in that reader's browser.
    const Original = Intl.NumberFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(
        container,
        <DryRun
          runLabel="Go"
          onRun={() => {}}
          plan={{ counts: { add: 1234, change: 0, remove: 0, skip: 0 }, items: [] }}
        />,
        { onRecoverableError },
      );
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("Adds 1.234");
    vi.restoreAllMocks();
  });
});
