import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Status, StatusDot, type StatusProps } from "./status.js";

const tones = ["default", "info", "success", "warning", "error", "progress"] as const;
const status = () => document.querySelector("[data-slot=status]") as HTMLElement;
const slot = (name: string) => document.querySelector(`[data-slot=status-${name}]`);

describe("Status", () => {
  it("is plain text to a screen reader, with the dot hidden", () => {
    render(<Status tone="success">Operational</Status>);
    expect(status()).toHaveTextContent(/^Operational$/);
    expect(status()).not.toHaveAttribute("role");
    expect(slot("mark")).toHaveAttribute("aria-hidden", "true");
    expect(slot("dot")).not.toBeNull();
  });

  it("asks for a word", () => {
    // @ts-expect-error: a coloured dot alone tells nothing to somebody who can't see the colour.
    render(<Status tone="error" />);
    expect(status()).toBeInTheDocument();
  });

  it("has an icon of another shape for each tone", () => {
    const shapes = tones.map((tone) => {
      const { unmount } = render(
        <Status tone={tone} variant="icon">
          Text
        </Status>,
      );
      const shape = slot("mark")?.querySelector("svg")?.innerHTML;
      expect(slot("dot")).toBeNull();
      unmount();
      return shape;
    });
    expect(new Set(shapes).size).toBe(tones.length);
  });

  it("draws a tone it doesn't know as the default one", () => {
    for (const tone of ["paused", "constructor"]) {
      const { unmount } = render(
        <Status tone={tone as StatusProps["tone"]} variant="icon">
          Paused
        </Status>,
      );
      expect(status()).toHaveAttribute("data-tone", "default");
      expect(slot("mark")?.querySelector("svg")).not.toBeNull();
      unmount();
    }
  });

  it("moves only with pulse, and stands still with reduced motion", () => {
    const { rerender } = render(<Status tone="info">Recording</Status>);
    expect(slot("dot")).not.toHaveClass("after:animate-ping");
    rerender(
      <Status tone="info" pulse>
        Recording
      </Status>,
    );
    expect(slot("dot")).toHaveClass("after:animate-ping", "motion-reduce:after:animate-none");
  });

  it("is a polite status with live", () => {
    render(<Status live>Waiting</Status>);
    expect(screen.getByRole("status")).toHaveTextContent("Waiting");
  });

  it("takes another icon, and none", () => {
    const { rerender } = render(<Status icon={<b data-testid="mark" />}>Text</Status>);
    expect(slot("mark")).toContainElement(screen.getByTestId("mark"));
    expect(slot("dot")).toBeNull();
    rerender(<Status icon={null}>Text</Status>);
    expect(slot("mark")).toBeNull();
  });

  it("merges className last, forwards its ref, renders another element and on a server", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <Status ref={ref} render={<p />} className="font-normal">
        Text
      </Status>,
    );
    expect(ref.current?.tagName).toBe("P");
    expect(ref.current).toHaveClass("font-normal");
    expect(ref.current).not.toHaveClass("font-medium");
    expect(renderToString(<Status>Text</Status>)).toContain("Text");
  });
});

describe("StatusDot", () => {
  it("is a picture with a name", () => {
    render(<StatusDot tone="success" label="Online" />);
    expect(screen.getByRole("img", { name: "Online" })).toHaveAttribute("data-tone", "success");
  });
});

it("has no axe violations", async () => {
  render(
    <main>
      {tones.map((tone) => (
        <Status key={tone} tone={tone} variant="soft" live>
          Text
        </Status>
      ))}
      <StatusDot label="Online" pulse />
    </main>,
  );
  await expectNoA11yViolations(document.body);
});
