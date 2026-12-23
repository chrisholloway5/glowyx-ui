import { render } from "@testing-library/react";
import { createRef, forwardRef } from "react";
import { describe, expect, it } from "vitest";
import { type PartProps, usePart } from "./use-part.js";

const Part = forwardRef<HTMLElement, PartProps<"div">>(function Part(props, ref) {
  return usePart("div", "thing", "flex px-4", props, ref, { role: "status" });
});

describe("usePart", () => {
  it("renders its element with data-slot, its classes, then the caller's", () => {
    const { container } = render(<Part className="mt-2" />);
    const part = container.firstElementChild;
    expect(part?.tagName).toBe("DIV");
    expect(part?.getAttribute("data-slot")).toBe("thing");
    expect(part?.getAttribute("class")).toBe("flex px-4 mt-2");
  });

  it("lets the caller's class win a Tailwind conflict", () => {
    const { container } = render(<Part className="px-2" />);
    expect(container.firstElementChild?.getAttribute("class")).toBe("flex px-2");
  });

  it("renders another element with render, keeping its slot and classes", () => {
    const { container } = render(<Part render={<section />} />);
    const part = container.firstElementChild;
    expect(part?.tagName).toBe("SECTION");
    expect(part?.getAttribute("data-slot")).toBe("thing");
    expect(part?.getAttribute("class")).toBe("flex px-4");
  });

  it("sets its own attributes, and the caller's props win", () => {
    const { container, rerender } = render(<Part />);
    expect(container.firstElementChild?.getAttribute("role")).toBe("status");
    rerender(<Part role="alert" />);
    expect(container.firstElementChild?.getAttribute("role")).toBe("alert");
  });

  it("forwards the ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<Part ref={ref} />);
    expect(ref.current).not.toBeNull();
    expect(ref.current).toBe(container.firstElementChild);
  });
});
