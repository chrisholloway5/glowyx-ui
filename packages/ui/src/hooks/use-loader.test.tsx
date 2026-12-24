import { render, screen } from "@testing-library/react";
import { createRef, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../test/a11y.js";
import { type LoaderOwnProps, loaderFill, useLoader } from "./use-loader.js";
import type { PartProps } from "./use-part.js";

type BlinkerProps = LoaderOwnProps & Omit<PartProps<"span">, "children">;

/** A loader as the library's own are made. */
const Blinker = forwardRef<HTMLElement, BlinkerProps>(function Blinker(props, ref) {
  return useLoader(
    "blinker",
    "aspect-square",
    props,
    ref,
    <span data-slot="blinker-dot" className={`size-full rounded-full ${loaderFill}`} />,
  );
});

const root = () => document.querySelector("[data-slot=blinker]") as HTMLElement;
const shapes = () => document.querySelector("[data-slot=blinker-shapes]") as HTMLElement;

describe("useLoader", () => {
  it("says its label in a status region and hides the shapes", () => {
    const { rerender } = render(<Blinker />);
    expect(screen.getByRole("status")).toHaveTextContent(/^Loading$/);
    expect(shapes()).toHaveAttribute("aria-hidden", "true");
    expect(shapes()).toContainElement(document.querySelector("[data-slot=blinker-dot]"));
    rerender(<Blinker label="Chargement" />);
    expect(screen.getByRole("status")).toHaveTextContent(/^Chargement$/);
  });

  it("has no role and no text when it is decorative", () => {
    render(<Blinker decorative label="Saving" />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(root().textContent).toBe("");
    expect(shapes()).toHaveAttribute("aria-hidden", "true");
  });

  it("hides the shapes for its delay, and neither the room nor the text", () => {
    const { rerender } = render(<Blinker delay={300} />);
    expect(shapes().style.animation).toContain("300ms");
    expect(shapes().style.animation).toContain("backwards");
    expect(root()).not.toHaveAttribute("style");
    expect(root()).toHaveClass("h-6");
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    for (const delay of [0, -5, Number.NaN]) {
      rerender(<Blinker delay={delay} />);
      expect(shapes().style.animation, String(delay)).toBe("");
    }
  });

  it("has a height for each size, which a class of the caller's wins over", () => {
    const { rerender } = render(<Blinker />);
    for (const [size, height] of Object.entries({
      xs: "h-3",
      sm: "h-4",
      md: "h-6",
      lg: "h-10",
      xl: "h-16",
    })) {
      rerender(<Blinker size={size as "xs"} />);
      expect(root()).toHaveClass(height, "aspect-square");
      expect(root()).toHaveAttribute("data-size", size);
    }
    rerender(<Blinker size="lg" className="size-24" />);
    expect(root()).toHaveClass("size-24");
    expect(root()).not.toHaveClass("h-10");
  });

  it("passes props, style and a ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(<Blinker ref={ref} id="wait" style={{ color: "red" }} delay={200} />);
    expect(ref.current).toBe(root());
    expect(root()).toHaveAttribute("id", "wait");
    expect(root().style.color).toBe("red");
  });

  it("renders on a server, with its keyframes when it waits", () => {
    const html = renderToString(<Blinker delay={300} />);
    expect(html).toContain("@keyframes glowyx-use-loader-appear");
    expect(html).toContain('role="status"');
    expect(renderToString(<Blinker />)).not.toContain("<style");
  });

  it("has no axe violations", async () => {
    render(
      <div>
        <Blinker />
        <Blinker decorative />
      </div>,
    );
    await expectNoA11yViolations(document.body);
  });
});
