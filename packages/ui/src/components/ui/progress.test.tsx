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

  it("counts steps, in words, and fills a step that is under way in part", () => {
    render(
      <Progress value={2.5} steps={5}>
        <ProgressLabel>Set up your shop</ProgressLabel>
        <ProgressValue />
      </Progress>,
    );
    const bar = screen.getByRole("progressbar", { name: "Set up your shop" });
    expect(bar).toHaveAttribute("aria-valuetext", "Step 2 of 5");
    expect(bar).toHaveAttribute("aria-valuemax", "5");
    expect(document.querySelector("[data-slot=progress-value]")).toHaveTextContent("Step 2 of 5");
    const fills = [...document.querySelectorAll<HTMLElement>("[data-slot=progress-step-fill]")];
    expect(fills.map(({ style }) => style.width)).toEqual(["100%", "100%", "50%", "0%", "0%"]);
  });

  it("takes other words for the steps, and keeps to their number", () => {
    render(
      <Progress value={9} steps={4} stepText={(value, steps) => `${value} von ${steps}`}>
        <ProgressValue>{(text) => `Schritt ${text}`}</ProgressValue>
      </Progress>,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "4 von 4");
    expect(document.querySelector("[data-slot=progress-value]")).toHaveTextContent(
      "Schritt 4 von 4",
    );
  });

  it("is one bar when there are too many steps, none, or no known value", () => {
    const { rerender } = render(<Progress value={50} steps={200} aria-label="Pages" />);
    const pieces = () => document.querySelectorAll("[data-slot=progress-step]");
    expect(pieces()).toHaveLength(0);
    expect(document.querySelector("[data-slot=progress-indicator]")).toHaveStyle({ width: "25%" });
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Step 50 of 200");
    rerender(<Progress value={50} steps={0} aria-label="Pages" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "100");
    rerender(<Progress value={null} steps={5} aria-label="Pages" />);
    expect(pieces()).toHaveLength(0);
    expect(document.querySelector("[data-indeterminate]")).not.toBeNull();
  });

  it("draws a buffer behind the bar, within the track, and doesn't read it", () => {
    const buffer = () => document.querySelector<HTMLElement>("[data-slot=progress-buffer]");
    const { rerender } = render(<Progress value={30} min={20} max={40} buffer={35} />);
    expect(buffer()?.style.width).toBe("75%");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "30");
    rerender(<Progress value={30} min={20} max={40} buffer={90} />);
    expect(buffer()?.style.width).toBe("100%");
    rerender(<Progress value={30} />);
    expect(buffer()).toBeNull();
  });

  it("has a size and a tone, and is as before without them", () => {
    const { rerender } = render(<Progress value={30} />);
    const track = () => document.querySelector("[data-slot=progress-track]");
    const indicator = () => document.querySelector("[data-slot=progress-indicator]");
    expect(track()).toHaveClass("h-(--glowyx-progress-size,--spacing(2))", "bg-muted");
    expect(indicator()).toHaveClass("bg-(--glowyx-progress-fill,--theme(--color-primary))");
    rerender(<Progress value={30} size="lg" tone="success" />);
    expect(track()).toHaveClass("h-4");
    expect(track()).not.toHaveClass("h-(--glowyx-progress-size,--spacing(2))");
    expect(indicator()).not.toHaveClass("bg-(--glowyx-progress-fill,--theme(--color-primary))");
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-tone", "success");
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
