import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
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
function Held(props: Partial<EscalationPolicyOwnProps>) {
  const [value, setValue] = useState(steps);
  return <EscalationPolicy steps={value} onStepsChange={setValue} locale="en-US" {...props} />;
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
    const field = screen.getByRole("spinbutton");
    expect(field).toHaveFocus();
    fireEvent.change(field, { target: { value: "20" } });
    expect(items()[1]).toContain("After 20 min");
    expect(screen.getByRole("spinbutton")).toHaveFocus();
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
    expect(screen.getByRole("spinbutton")).toHaveFocus();
  });
});
