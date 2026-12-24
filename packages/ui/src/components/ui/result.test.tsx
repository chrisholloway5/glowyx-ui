import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Result,
  ResultActions,
  ResultDescription,
  ResultDetails,
  ResultIcon,
  type ResultProps,
  type ResultStatus,
  ResultTitle,
} from "./result.js";

const Example = (props: ResultProps) => (
  <Result {...props}>
    <ResultIcon />
    <ResultTitle>Payment received</ResultTitle>
    <ResultDescription>We've sent a receipt to ada@example.com.</ResultDescription>
    <ResultDetails>
      <code>ord_8F2K</code>
    </ResultDetails>
    <ResultActions>
      <a href="#orders">See your orders</a>
    </ResultActions>
  </Result>
);
const heading = () => screen.getByRole("heading");
const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);

function Form() {
  const [sent, setSent] = useState(false);
  const [times, setTimes] = useState(0);
  if (!sent) {
    return (
      <button type="button" onClick={() => setSent(true)}>
        Send
      </button>
    );
  }
  return (
    <>
      <Example focusOnMount />
      <button type="button" onClick={() => setTimes(times + 1)}>
        Again
      </button>
    </>
  );
}

describe("Result", () => {
  it("says the status before the title, and hides the mark", async () => {
    render(<Example />);
    expect(heading()).toHaveAccessibleName("Success: Payment received");
    expect(slot("result-icon")).toHaveAttribute("aria-hidden", "true");
    // Read once: by the focus or from the top of the page, not by a live region too.
    expect(document.querySelector("[role=status],[role=alert],[aria-live]")).toBeNull();
    await expectNoA11yViolations(document.body);
  });

  it("takes another word, or none", () => {
    const { rerender } = render(<Example status="error" statusLabel="Fehler:" />);
    expect(heading()).toHaveAccessibleName("Fehler: Payment received");
    rerender(<Example status="not-found" statusLabel={null} />);
    expect(heading()).toHaveAccessibleName("Payment received");
  });

  it("is a page's heading when it is large, and a section's when it isn't", () => {
    const { rerender } = render(<Example />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    rerender(<Example size="md" />);
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    rerender(
      <Result size="md">
        <ResultTitle render={<h3 />}>Sent</ResultTitle>
      </Result>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Success: Sent" })).toBeInTheDocument();
  });

  it.each<[ResultStatus, string]>([
    ["success", "[data-result=success]"],
    ["info", "[data-result=info]"],
    ["warning", "[data-result=warning]"],
    ["error", "[data-result=error]"],
    ["pending", ".lucide-clock"],
    ["not-found", ".lucide-route-off"],
    ["forbidden", ".lucide-lock-keyhole"],
    ["server-error", ".lucide-server-crash"],
    ["maintenance", ".lucide-wrench"],
  ])("has a mark of its own for %s", (status, mark) => {
    render(<Example status={status} />);
    expect(slot("result-icon")?.querySelectorAll(mark)).toHaveLength(1);
  });

  it("glows and moves only for a success", () => {
    const { rerender } = render(<Example />);
    expect(slot("result-mark-halo")).toBeInTheDocument();
    rerender(<Example status="error" />);
    expect(slot("result-mark-halo")).toBeNull();
  });

  it("keeps its mark when it renders again, so that it is drawn once", () => {
    const { rerender } = render(<Example />);
    const stroke = slot("result-mark-stroke");
    rerender(<Example className="mt-4" />);
    expect(slot("result-mark-stroke")).toBe(stroke);
  });

  it("shows a picture in place of the mark", () => {
    render(
      <Result status="not-found">
        <ResultIcon>
          <svg data-testid="picture" />
        </ResultIcon>
      </Result>,
    );
    expect(slot("result-icon")).toContainElement(screen.getByTestId("picture"));
    expect(document.querySelector(".lucide-route-off")).toBeNull();
  });

  it("leaves the focus alone unless it is told to take it", async () => {
    render(<Example />);
    await frame();
    expect(document.body).toHaveFocus();
    expect(heading()).not.toHaveAttribute("tabindex");
  });

  it("moves the focus to the title once, without scrolling", async () => {
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(
      <StrictMode>
        <Form />
      </StrictMode>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await frame();
    expect(heading()).toHaveFocus();
    expect(focus.mock.lastCall).toEqual([{ preventScroll: true }]);
    await userEvent.tab();
    expect(screen.getByRole("link")).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Again" }));
    await frame();
    expect(heading()).not.toHaveFocus();
    focus.mockRestore();
  });

  it("passes on props and refs, and renders on a server", () => {
    const root = createRef<HTMLElement>();
    const title = createRef<HTMLElement>();
    render(
      <Result ref={root} className="py-2" id="done">
        <ResultTitle ref={title}>Done</ResultTitle>
      </Result>,
    );
    expect(root.current).toHaveAttribute("id", "done");
    expect(root.current).not.toHaveClass("py-8");
    expect(title.current).toBe(heading());
    expect(renderToString(<Example />)).toContain("Payment received");
  });
});
