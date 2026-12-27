import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import {
  EscalationPolicy,
  type EscalationPolicyOwnProps,
  type EscalationStep,
  policyFaults,
} from "./escalation-policy.js";

const ana = { kind: "person" as const, id: "a", name: "Ana" };
const steps: EscalationStep[] = [
  { id: "1", after: 0, targets: [ana], ways: ["push"] },
  { id: "2", after: 10, targets: [ana, { ...ana, id: "b", name: "Ben" }], ways: ["call"] },
];
function Held({
  onSteps,
  ...props
}: Partial<EscalationPolicyOwnProps> & { onSteps?: (steps: EscalationStep[]) => void }) {
  const [value, setValue] = useState(steps);
  const change = (next: EscalationStep[]) => {
    setValue(next);
    onSteps?.(next);
  };
  return <EscalationPolicy steps={value} onStepsChange={change} locale="en-US" {...props} />;
}
const items = () => screen.getAllByRole("listitem").map((li) => li.textContent);

describe("EscalationPolicy", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<EscalationPolicy ref={ref} className="opacity-50" steps={[]} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<EscalationPolicy steps={steps} />)).toContain("At once");
  });

  it("has no axe violations", async () => {
    render(<Held onTest={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit step 1" }));
    await expectNoA11yViolations(document.body);
  });

  it("reads in sentences", () => {
    render(<EscalationPolicy steps={steps} locale="en-US" />);
    expect(items()).toEqual(["At once: push to Ana", "After 10 min: call Ana and Ben"]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("finds its faults", () => {
    expect(
      policyFaults([
        { id: "x", after: 5, targets: [], ways: ["call"] },
        { id: "y", after: 5, targets: [ana], ways: [] },
      ]),
    ).toEqual([
      { step: "x", fault: "nobody" },
      { step: "y", fault: "no-way" },
      { step: "y", fault: "too-close" },
    ]);
  });

  it("keeps the focus in the minutes while the step moves, and gives it back on Done", async () => {
    const user = userEvent.setup();
    render(<Held />);
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    const field = screen.getByRole("textbox");
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: "20" } });
    expect(items()[1]).toContain("After 20 min");
    expect(screen.getByRole("textbox")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByRole("button", { name: "Edit step 2" })).toHaveFocus();
  });

  it("goes to the next step's button after removing", async () => {
    const user = userEvent.setup();
    render(<Held />);
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    await user.click(screen.getByRole("button", { name: "Remove step" }));
    expect(screen.getByRole("button", { name: "Edit step 1" })).toHaveFocus();
  });

  it("shows the running step and the time to the next", () => {
    const active = { step: "1", since: "2026-05-04T10:00:00Z" };
    vi.useFakeTimers({ now: new Date("2026-05-04T10:04:00Z") });
    const { rerender } = render(<EscalationPolicy steps={steps} active={active} repeat={3} />);
    const current = screen.getAllByRole("listitem")[0];
    expect(current).toHaveAttribute("aria-current", "step");
    expect(current).toHaveTextContent("Next in 6 min");
    expect(screen.getByText(/up to 3 times/)).toBeInTheDocument();
    rerender(<EscalationPolicy steps={steps} active={{ ...active, answeredBy: "Ben" }} />);
    expect(screen.getByText("Ben answered")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("keeps the focus inside when a target is taken out", async () => {
    const user = userEvent.setup();
    render(<Held />);
    await user.click(screen.getByRole("button", { name: "Edit step 2" }));
    await user.click(screen.getByRole("button", { name: "Take out Ben" }));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    vi.useRealTimers();
    const html = renderToString(
      <EscalationPolicy steps={[{ id: "1", after: 1840, targets: [ana], ways: ["call"] }]} />,
    );
    expect(html).toContain("After 1,840 min");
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
    let root: Root | undefined;
    // Else its clock would go on in the tests after this one.
    onTestFinished(() => act(() => root?.unmount()));
    await act(async () => {
      root = hydrateRoot(
        container,
        <EscalationPolicy steps={[{ id: "1", after: 1840, targets: [ana], ways: ["call"] }]} />,
        { onRecoverableError },
      );
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("After 1.840 min");
    vi.restoreAllMocks();
  });

  it("tests a step on oneself and says why that failed", async () => {
    const onTest = vi
      .fn()
      .mockRejectedValueOnce(new Error("No telephone"))
      .mockRejectedValue(undefined);
    const user = userEvent.setup();
    const { container } = render(<Held onTest={onTest} />);
    expect(container.querySelector("[data-slot=escalation-policy-failed]")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    await user.click(screen.getAllByRole("button", { name: "Test on me" })[0] as Element);
    expect(onTest).toHaveBeenCalledWith(steps[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("No telephone");
    // Without a reason, in words of its own.
    await user.click(screen.getAllByRole("button", { name: "Test on me" })[0] as Element);
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("offers nothing to change when it is read only, and no time without a next step", () => {
    const active = { step: "2", since: "2026-05-04T10:00:00Z" };
    const { container } = render(<Held readOnly active={active} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container).not.toHaveTextContent("Next in");
    expect(screen.getAllByRole("listitem")[1]).toHaveTextContent("Now.");
  });

  const field = () => screen.getByRole("textbox", { name: "Minutes after the fault" });

  it("takes a number typed digit by digit while its step moves", async () => {
    const user = userEvent.setup();
    const onStepsChange = vi.fn();
    render(<Held onSteps={onStepsChange} />);
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    await user.clear(field());
    await user.keyboard("150");
    expect(field()).toHaveValue("150");
    expect(field()).toHaveFocus();
    expect(items()[1]).toContain("After 150 min");
    expect(onStepsChange.mock.lastCall?.[0][0].after).toBe(150);
  });

  it("leaves the focus where somebody has put it while the clock goes on", async () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:04:00Z") });
    render(<Held active={{ step: "1", since: "2026-05-04T10:00:00Z" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit step 1" }));
    expect(field()).toHaveFocus();
    await act(async () => field().blur());
    await passTime(3000, 1000);
    expect(document.body).toHaveFocus();
    vi.useRealTimers();
  });

  it("counts its rounds as people do", () => {
    const { container, rerender } = render(<EscalationPolicy steps={steps} repeat={1} />);
    expect(container).toHaveTextContent("Then once more from the start");
    rerender(<EscalationPolicy steps={steps} />);
    expect(container).not.toHaveTextContent("from the start");
  });

  it("names a step that reaches nobody or has no way, where it stands", () => {
    const faulty: EscalationStep[] = [
      { id: "1", after: 0, targets: [ana], ways: ["call"] },
      { id: "2", after: 0, targets: [], ways: [] },
    ];
    render(<EscalationPolicy steps={faulty} locale="en-US" />);
    const [good, bad] = screen.getAllByRole("listitem");
    expect(good).toHaveTextContent(/^At once: call Ana$/);
    expect(good).not.toHaveClass("border-warning");
    expect(bad).toHaveTextContent("Nobody");
    expect(bad).toHaveTextContent("No way to reach them");
    expect(bad).toHaveTextContent("Comes in the same minute as the one before");
    expect(bad).toHaveClass("border-warning");
  });

  it("stands still once somebody has answered", () => {
    const active = { step: "1", since: Date.now() };
    const { rerender } = render(<EscalationPolicy steps={steps} active={active} />);
    const [current, next] = screen.getAllByRole("listitem");
    expect(current).toHaveTextContent(/^Now\. At once/);
    expect(next).not.toHaveAttribute("aria-current");
    expect(next).not.toHaveTextContent("Now.");
    expect(current).toHaveTextContent("Next in");
    expect(next).not.toHaveTextContent("Next in");
    rerender(<EscalationPolicy steps={steps} active={{ ...active, answeredBy: "Ben" }} />);
    expect(current).toHaveTextContent("Ben answered");
    expect(current).not.toHaveTextContent("Now.");
    expect(current).not.toHaveTextContent("Next in");
    expect(next).not.toHaveTextContent("answered");
  });

  it("names who a rota is right now", () => {
    const desk = { kind: "rota" as const, id: "n", name: "Night desk", now: "Ben" };
    render(<EscalationPolicy steps={[{ id: "1", after: 0, targets: [desk], ways: ["call"] }]} />);
    expect(items()).toEqual(["At once: call Night desk (now Ben)"]);
  });

  it("keeps the focus when somebody else takes the step away that is being changed", async () => {
    const own = { onStepsChange: () => {} };
    const { container, rerender } = render(<EscalationPolicy steps={steps} {...own} />);
    await userEvent.click(screen.getByRole("button", { name: "Edit step 2" }));
    expect(field()).toHaveFocus();
    rerender(<EscalationPolicy steps={steps.slice(0, 1)} {...own} />);
    expect(screen.getByRole("button", { name: "Add a step" })).toHaveFocus();
    // And when it may only be read from now on, the fields go.
    await userEvent.click(screen.getByRole("button", { name: "Edit step 1" }));
    rerender(<EscalationPolicy steps={[]} {...own} readOnly />);
    expect(container.firstElementChild).toHaveFocus();
    rerender(<EscalationPolicy steps={steps} {...own} readOnly />);
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("offers only the test where nothing can be changed, one at a time", async () => {
    let refuse = (_: unknown) => {};
    const onTest = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockImplementation(() => new Promise((_, no) => (refuse = no)));
    const { container } = render(<EscalationPolicy steps={steps} onTest={onTest} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Test on me", "Test on me"]);
    const [first, second] = buttons as [HTMLElement, HTMLElement];
    await userEvent.click(first);
    expect(await screen.findByRole("status")).toHaveTextContent("The test is on its way to you");
    await userEvent.click(first);
    // What came of the last one says nothing of this one.
    expect(container.querySelector("[data-slot=escalation-policy-tested]")).toBeNull();
    await userEvent.click(second);
    expect(second).toHaveAttribute("aria-disabled", "true");
    expect(onTest).toHaveBeenCalledTimes(2);
    await act(async () => refuse("no"));
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("adds a step after the last, opens it, and goes back when it is removed", async () => {
    const user = userEvent.setup();
    const onSteps = vi.fn();
    render(<Held onSteps={onSteps} />);
    await user.click(screen.getByRole("button", { name: "Add a step" }));
    const added = onSteps.mock.lastCall?.[0] as EscalationStep[];
    expect(added.map(({ after }) => after)).toEqual([0, 10, 20]);
    expect(added[2]).toMatchObject({ targets: [], ways: ["push"] });
    expect(screen.getByRole("textbox", { name: "Minutes after the fault" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Done" })).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("button", { name: "Remove step" }));
    expect(screen.getByRole("button", { name: "Edit step 2" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Edit step 2" }));
    await user.click(screen.getByRole("button", { name: "Remove step" }));
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    await user.click(screen.getByRole("button", { name: "Remove step" }));
    expect(screen.getByRole("button", { name: "Add a step" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Add a step" }));
    expect(onSteps).toHaveBeenLastCalledWith([expect.objectContaining({ after: 0 })]);
  });

  it("changes the ways of one step only, and hands its people to the page's own picker", async () => {
    const user = userEvent.setup();
    const onSteps = vi.fn();
    const targetPicker: EscalationPolicyOwnProps["targetPicker"] = ({ value, onValueChange }) => (
      <button type="button" onClick={() => onValueChange([...value, ana])}>
        Add to {value.length}
      </button>
    );
    render(<Held onSteps={onSteps} targetPicker={targetPicker} />);
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    const way = (name: string) => screen.getByRole("checkbox", { name });
    expect(way("push to")).toBeChecked();
    expect(way("call")).not.toBeChecked();
    await user.click(way("push to"));
    expect(onSteps).toHaveBeenLastCalledWith([{ ...steps[0], ways: [] }, steps[1]]);
    expect(screen.queryByRole("button", { name: /^Take out/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Add to 1" }));
    expect(onSteps).toHaveBeenLastCalledWith([
      { ...steps[0], ways: [], targets: [ana, ana] },
      steps[1],
    ]);
  });

  it("reads as a sentence with every mixture of ways", async () => {
    const user = userEvent.setup();
    render(<Held />);
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    await user.click(screen.getByRole("checkbox", { name: "call" }));
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("At once: call and push to Ana");
    await user.click(screen.getByRole("checkbox", { name: "mail" }));
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(
      "At once: call, mail, and push to Ana",
    );
  });

  it("names the ways, and says at its step what came of a test", async () => {
    let done = () => {};
    const onTest = vi
      .fn()
      .mockImplementationOnce(() => new Promise<void>((resolve) => (done = resolve)))
      .mockRejectedValueOnce(new Error("No telephone"));
    const user = userEvent.setup();
    render(<Held onTest={onTest} />);
    await user.click(screen.getByRole("button", { name: "Edit step 1" }));
    expect(screen.getByRole("group", { name: "How" })).toBeInTheDocument();
    const [first, second] = screen.getAllByRole("button", { name: "Test on me" });
    await user.click(second as Element);
    expect(second).toHaveAttribute("aria-busy", "true");
    expect(first).not.toHaveAttribute("aria-busy");
    await act(async () => done());
    const [one, two] = screen.getAllByRole("listitem");
    expect(two).toHaveTextContent("The test is on its way to you");
    expect(one).not.toHaveTextContent("The test is on its way to you");
    await user.click(first as Element);
    expect(one).toHaveTextContent("No telephone");
    expect(two).not.toHaveTextContent("The test is on its way to you");
  });

  it("lets the page listen too", () => {
    const onFocus = vi.fn();
    render(<EscalationPolicy steps={steps} onStepsChange={() => {}} onFocus={onFocus} />);
    act(() => screen.getByRole("button", { name: "Add a step" }).focus());
    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});
