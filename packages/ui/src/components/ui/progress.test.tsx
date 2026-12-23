import { render, screen } from "@testing-library/react";
import { createRef, version } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Progress, ProgressLabel, ProgressValue } from "./progress.js";

function Example({ value }: { value: number | null }) {
  return (
    <Progress value={value}>
      <ProgressLabel>Uploading</ProgressLabel>
      <ProgressValue />
    </Progress>
  );
}

describe("Progress", () => {
  it("shows its value as a bar and as text", () => {
    render(<Example value={60} />);
    const bar = screen.getByRole("progressbar", { name: "Uploading" });
    expect(bar).toHaveAttribute("aria-valuenow", "60");
    expect(document.querySelector("[data-slot=progress-indicator]")).toHaveStyle({ width: "60%" });
    expect(document.querySelector("[data-slot=progress-value]")).toHaveTextContent("60%");
  });

  it("is indeterminate with value null", () => {
    render(<Example value={null} />);
    const bar = screen.getByRole("progressbar", { name: "Uploading" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveAttribute("aria-valuetext", "indeterminate progress");
    expect(document.querySelector("[data-slot=progress-indicator]")).toHaveAttribute(
      "data-indeterminate",
    );
  });

  it("formats its text with a children function", () => {
    render(
      <Progress value={60}>
        <ProgressLabel>Uploading</ProgressLabel>
        <ProgressValue>{(formatted) => `${formatted} done`}</ProgressValue>
      </Progress>,
    );
    expect(document.querySelector("[data-slot=progress-value]")).toHaveTextContent("60% done");
  });

  it.skipIf(Number(version.split(".")[0]) < 19)(
    "ships its keyframes once, however many bars",
    () => {
      render(
        <>
          <Progress value={null} aria-label="One" />
          <Progress value={null} aria-label="Two" />
        </>,
      );
      const styles = document.head.querySelectorAll('style[data-href="glowyx-progress"]');
      expect(styles).toHaveLength(1);
      expect(styles[0]?.textContent).toContain("@keyframes glowyx-progress-indeterminate");
    },
  );

  it("leaves its keyframes out while it has a value", () => {
    // The indicator's class names the animation, so look for the keyframes themselves.
    const withValue = renderToString(<Progress value={60} aria-label="Upload" />);
    expect(withValue).not.toContain("<style");
    expect(withValue).not.toContain("@keyframes");
    expect(renderToString(<Progress value={null} aria-label="Upload" />)).toContain(
      "@keyframes glowyx-progress-indeterminate",
    );
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Progress ref={ref} value={10} aria-label="Upload" className="gap-4" data-testid="p" />);
    const root = screen.getByTestId("p");
    expect(ref.current).toBe(root);
    expect(root.className).toContain("gap-4");
    expect(root.className).not.toMatch(/(^|\s)gap-2(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Example value={60} />);
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual([
      "progress",
      "progress-header",
      "progress-label",
      "progress-value",
      "progress-track",
      "progress-indicator",
    ]);
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Example value={60} />)).not.toThrow();
    expect(() => renderToString(<Example value={null} />)).not.toThrow();
  });

  it("has no axe violations with a value and without", async () => {
    const { rerender } = render(<Example value={60} />);
    await expectNoA11yViolations(document.body);
    rerender(<Example value={null} />);
    await expectNoA11yViolations(document.body);
  });
});
