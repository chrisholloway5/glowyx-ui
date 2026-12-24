import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FitText } from "./fit-text.js";

const lines = () => [...document.querySelectorAll<HTMLElement>("[data-slot=fit-text-line]")];
const variable = (name: string) => lines()[0]?.style.getPropertyValue(`--glowyx-fit-text-${name}`);

afterEach(() => vi.unstubAllGlobals());

describe("FitText", () => {
  it("is one text in one heading", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <FitText ref={ref} render={<h1 />} className="mt-4" id="title">
        Garden Fair
      </FitText>,
    );
    const heading = screen.getByRole("heading", { level: 1, name: "Garden Fair" });
    expect(heading).toBe(ref.current);
    expect(heading).toHaveAttribute("data-slot", "fit-text");
    expect(heading).toHaveClass("mt-4");
    expect(heading.id).toBe("title");
    expect(lines()).toHaveLength(1);
    await expectNoA11yViolations(container);
  });

  it("draws nothing without a text", () => {
    const { container } = render(
      <>
        <FitText />
        <FitText>{""}</FitText>
        <FitText eachLine>{" \n "}</FitText>
        <FitText>{false}</FitText>
      </>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("makes a line of each child and each line of a text, that read as one", () => {
    render(
      <FitText eachLine render={<h2 />}>
        {"Harbour\nLights"}
        <>
          <b>Friday</b>
          <i>at nine</i>
        </>
      </FitText>,
    );
    expect(lines().map((line) => line.textContent)).toEqual([
      "Harbour",
      "Lights",
      "Friday",
      "at nine",
    ]);
    expect(screen.getByRole("heading").textContent).toBe("Harbour Lights Friday at nine");
  });

  it("leaves the fitting to a browser that can, between the same sizes", () => {
    render(
      <FitText min={20} max={100}>
        Garden Fair
      </FitText>,
    );
    expect(variable("min")).toBe("1.25rem");
    expect(variable("most")).toBe("500%");
    expect(lines()[0]?.className).toContain("supports-[text-fit:grow]:[text-fit:grow_consistent");
  });

  it("measures nothing where the browser does it", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    const styles = vi.spyOn(window, "getComputedStyle");
    render(<FitText>Garden Fair</FitText>);
    expect(styles).not.toHaveBeenCalled();
    styles.mockRestore();
  });

  it("only shrinks without grow, from the size around it", () => {
    render(<FitText grow={false}>Maximiliane Featherstonehaugh</FitText>);
    expect(variable("size")).toMatch(/^min\(1em, max\(0\.75rem, [\d.]+cqi\)\)$/);
    expect(lines()[0]?.className).not.toContain("text-fit:grow");
  });

  it("sends a size from a server that goes by the letters", () => {
    const sizeOf = (text: string) =>
      Number(/([\d.]+)cqi/.exec(renderToString(<FitText>{text}</FitText>))?.[1]);
    expect(sizeOf("Go")).toBeGreaterThan(sizeOf("Garden Fair"));
    expect(sizeOf("Garden Fair")).toBeGreaterThan(8);
    expect(sizeOf("庭園市")).toBeCloseTo(30, 0);
  });

  it("fills a box with as many lines as it likes, unless it is told", () => {
    const { rerender } = render(<FitText by="box">Garden Fair</FitText>);
    const root = () => document.querySelector("[data-slot=fit-text]");
    expect(root()).toHaveAttribute("data-by", "box");
    expect(root()).toHaveClass("h-full");
    // Lines that each fill the width can't fill a height too.
    rerender(
      <FitText by="box" eachLine>
        Garden Fair
      </FitText>,
    );
    expect(root()).toHaveAttribute("data-by", "width");
  });
});
