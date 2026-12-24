import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { Container, ContainerBleed, type ContainerProps } from "./container.js";
import { Stack } from "./stack.js";

const box = () => screen.getByTestId("box");
const cssVar = (element: HTMLElement, name: string) => element.style.getPropertyValue(name);

describe("Container", () => {
  it("is a plain div of 72rem in the middle, without a role or a style", () => {
    render(<Container data-testid="box" />);
    expect(box().tagName).toBe("DIV");
    expect(defaultClasses(box())).toEqual(
      expect.arrayContaining(["mx-auto", "[--glowyx-container-width:72rem]"]),
    );
    expect(box()).toHaveAttribute("data-size", "lg");
    expect(box()).not.toHaveAttribute("role");
    expect(box()).not.toHaveAttribute("style");
    expect(box()).not.toHaveClass("@container");
  });

  it.each(["prose", "sm", "md", "lg", "xl", "full"] as const)("has one width as %s", (size) => {
    render(<Container data-testid="box" size={size} />);
    expect(box().className.match(/\[--glowyx-container-width:/g)).toHaveLength(1);
  });

  it("takes a gutter of the caller's in place of its own, for each width", () => {
    const { rerender } = render(<Container data-testid="box" gutter={{ base: 2, md: "3rem" }} />);
    expect(cssVar(box(), "--glowyx-container-gutter")).toBe(
      "var(--glowyx-container-gutter-md, calc(var(--spacing, 0.25rem) * 2))",
    );
    expect(box().className).not.toContain("--glowyx-container-gutter:1rem");
    // Below the first width given it has the usual one of a phone, not none.
    rerender(<Container data-testid="box" gutter={{ md: 8 }} />);
    expect(cssVar(box(), "--glowyx-container-gutter")).toBe(
      "var(--glowyx-container-gutter-md, 1rem)",
    );
    rerender(<Container data-testid="box" gutter={0} />);
    expect(cssVar(box(), "--glowyx-container-gutter")).toBe("0px");
  });

  it("keeps its own props off the element, and the caller's classes and styles on it", () => {
    render(
      <Container
        data-testid="box"
        size="sm"
        align="start"
        gutter={2}
        measured
        className="flex mx-4"
        style={{ color: "red" }}
      />,
    );
    expect(box().getAttributeNames().sort()).toEqual([
      "class",
      "data-align",
      "data-size",
      "data-slot",
      "data-testid",
      "style",
    ]);
    expect(box()).toHaveClass("@container", "flex", "mx-4");
    expect(box()).toHaveStyle({ color: "rgb(255, 0, 0)" });
    expect(cssVar(box(), "--glowyx-container-gutter")).not.toBe("");
  });

  it("is another element or a Stack with render, and hands on its ref", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Container ref={ref} render={<Stack gap={6} render={<main />} />}>
        <p>Text</p>
      </Container>,
    );
    const main = screen.getByRole("main");
    expect(ref.current).toBe(main);
    expect(defaultClasses(main)).toEqual(
      expect.arrayContaining(["flex", "flex-col", "[--glowyx-container-width:72rem]"]),
    );
    expect(main).toHaveAttribute("data-slot", "container");
  });

  it("server-renders", () => {
    expect(
      renderToString(
        <Container>
          <ContainerBleed reach="screen">Band</ContainerBleed>
        </Container>,
      ),
    ).toContain("Band");
  });
});

describe("ContainerBleed", () => {
  it("goes over the gutter, unless it is told to go to the screen", () => {
    const { rerender } = render(<ContainerBleed data-testid="box" />);
    expect(box()).toHaveAttribute("data-reach", "gutter");
    expect(box()).not.toHaveAttribute("data-inset");
    rerender(<ContainerBleed data-testid="box" reach="screen" inset />);
    expect(box()).toHaveAttribute("data-reach", "screen");
    expect(box()).toHaveAttribute("data-inset", "");
  });

  it("gives a Container in it its margin back, but not when it is inset itself", () => {
    const { rerender } = render(<ContainerBleed data-testid="box" />);
    expect(box()).toHaveClass("*:[--glowyx-container-outer:1]");
    rerender(<ContainerBleed data-testid="box" inset />);
    expect(box()).not.toHaveClass("*:[--glowyx-container-outer:1]");
  });

  it("has no violations", async () => {
    const { container } = render(
      <Container render={<main />}>
        <h1>Bread</h1>
        <ContainerBleed render={<figure />}>
          <figcaption>A loaf</figcaption>
        </ContainerBleed>
      </Container>,
    );
    await expectNoA11yViolations(container);
  });
});

it("types", () => {
  expectTypeOf<ContainerProps["gutter"]>().not.toBeAny();
  // @ts-expect-error there is no such size
  <Container size="huge" />;
});
