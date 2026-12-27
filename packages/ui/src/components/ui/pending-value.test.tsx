import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PendingValue } from "./pending-value.js";

const props = { value: "1,200 euros", pending: "1,350 euros", locale: "en-US" } as const;
const details = () => screen.getByRole("button", { name: "Details of the pending value" });
const current = () => document.querySelector("[data-slot=pending-value-current]");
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

  it("has no button when there is nothing to tell or take back", () => {
    const { container } = render(<PendingValue {...props} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    // Whoever sees it still sees that the value waits.
    expect(container.querySelector("[data-slot=pending-value-icon]")).toBeInTheDocument();
  });

  it.each(["by", "since", "reason", "from"])("has a button for %s alone", (name) => {
    render(<PendingValue {...props} {...{ [name]: "2026-05-02" }} />);
    expect(details()).toBeInTheDocument();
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
    // Once it was read it is gone.
    await userEvent.keyboard("{Escape}");
    await userEvent.click(details());
    expect(screen.getByRole("button", { name: "Withdraw" })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("has words of its own when it gives no reason", async () => {
    render(<PendingValue {...props} onWithdraw={() => Promise.reject()} />);
    await userEvent.click(details());
    await userEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("goes back to the button when the app is slow to drop the value, then to the value", async () => {
    const at = (pending: string | null) => (
      <PendingValue value="12" pending={pending} onWithdraw={async () => {}} />
    );
    const { rerender } = render(at("14"));
    await userEvent.click(details());
    await userEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    await vi.waitFor(() => expect(details()).toHaveFocus());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(at(null));
    expect(current()).toHaveFocus();
  });

  it("keeps the focus when somebody says yes while the button has it", () => {
    const { rerender } = render(<PendingValue value="12" pending="14" by="Ben" />);
    act(() => details().focus());
    rerender(<PendingValue value="14" by="Ben" />);
    expect(current()).toHaveTextContent("14");
    expect(current()).toHaveFocus();
  });

  it("keeps the focus when somebody says yes while the popup is open", async () => {
    const at = (pending?: string) => <PendingValue value="14" pending={pending} by="Ben" />;
    const { rerender } = render(at("16"));
    await userEvent.click(details());
    await vi.waitFor(() =>
      expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement),
    );
    rerender(at());
    await vi.waitFor(() => expect(current()).toHaveFocus());
    // The next one that waits doesn't open by itself.
    rerender(at("18"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("looks like the text around it once nothing waits", () => {
    const { container, rerender } = render(<PendingValue value="12" pending="14" size="sm" />);
    expect(root(container)).toHaveClass("text-sm");
    expect(current()).toHaveClass("font-semibold");
    rerender(<PendingValue value="14" size="sm" />);
    expect(root(container)).not.toHaveClass("text-sm");
    expect(current()).not.toHaveClass("font-semibold");
  });

  it("takes the focus from nobody when somebody says yes", () => {
    const { rerender } = render(<PendingValue value="12" pending="14" by="Ben" />);
    rerender(<PendingValue value="14" by="Ben" />);
    expect(document.body).toHaveFocus();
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
