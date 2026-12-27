import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PendingValue } from "./pending-value.js";

const props = { value: "1,200 euros", pending: "1,350 euros", locale: "en-US" } as const;
const details = () => screen.getByRole("button", { name: "Details of the pending value" });
const root = (container: HTMLElement) => container.querySelector("[data-slot=pending-value]");

/** An app that drops the waiting value once it is withdrawn. */
function Live() {
  const [pending, setPending] = useState<string | null>("14");
  return <PendingValue value="12" pending={pending} onWithdraw={async () => setPending(null)} />;
}

describe("PendingValue", () => {
  it.each([undefined, null])("draws the value alone when pending is %s", (pending) => {
    const { container } = render(<PendingValue value="12" pending={pending} />);
    expect(container.innerHTML).toBe("12");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("draws nothing extra when pending equals value", () => {
    const { container } = render(<PendingValue value={12} pending={12} />);
    expect(container.innerHTML).toBe("12");
  });

  it("reads as one sentence, with the value in force first", () => {
    const { container } = render(<PendingValue {...props} />);
    expect(root(container)?.textContent).toBe(
      "1,200 euros, will be 1,350 euros waiting for approval",
    );
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("opens who changed it, since when and why, and the day it holds from", async () => {
    render(
      <PendingValue
        {...props}
        by="Ben"
        since="2026-05-02T09:00:00Z"
        reason="Costs rose"
        from="2026-06-01"
      />,
    );
    await userEvent.click(details());
    const dialog = screen.getByRole("dialog", { name: "Waiting for approval" });
    expect(dialog).toHaveTextContent("Changed byBen");
    expect(dialog).toHaveTextContent("Since");
    expect(dialog).toHaveTextContent("ReasonCosts rose");
    expect(dialog).toHaveTextContent("Holds from June 1");
    expect(screen.queryByRole("button", { name: "Withdraw" })).not.toBeInTheDocument();
  });

  it("withdraws and moves the focus to the value", async () => {
    render(<Live />);
    await userEvent.click(details());
    await userEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    await vi.waitFor(() => expect(screen.getByText("12")).toHaveFocus());
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the popup and shows why it could not be withdrawn", async () => {
    render(<PendingValue {...props} onWithdraw={() => Promise.reject(new Error("Too late."))} />);
    await userEvent.click(details());
    await userEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Too late.");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = render(<PendingValue ref={ref} {...props} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<PendingValue {...props} />)).toContain("1,350 euros");
  });

  it("has no axe violations", async () => {
    render(<PendingValue {...props} by="Ben" />);
    await userEvent.click(details());
    await expectNoA11yViolations(document.body);
  });
});
