import { render, screen } from "@testing-library/react";
import { type ComponentProps, createRef, Fragment } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Card } from "./card.js";
import { LayoutItem } from "./layout-item.js";
import { Stack, type StackProps } from "./stack.js";

const stack = () => screen.getByTestId("stack");
const cssVar = (element: HTMLElement, name: string) => element.style.getPropertyValue(name);
/** What is in the stack, in order: a text, or "|" for a divider. */
const order = () =>
  Array.from(stack().childNodes, (node) =>
    node instanceof HTMLElement && node.dataset.slot === "stack-divider" ? "|" : node.textContent,
  ).join("");

describe("Stack", () => {
  it("is a column with a gap of 1rem, and has no role", () => {
    render(<Stack data-testid="stack" />);
    expect(stack()).toHaveClass("flex", "flex-col", "gap-4");
    expect(stack()).toHaveAttribute("data-slot", "stack");
    expect(stack()).not.toHaveAttribute("role");
    expect(stack()).not.toHaveAttribute("style");
    expect(stack().className).not.toContain("--glowyx-at-");
  });

  it("keeps its own props off the element", () => {
    render(
      <Stack
        data-testid="stack"
        direction="row"
        reverse
        wrap
        align="center"
        justify="between"
        gap={2}
        rowGap={1}
        padding={1}
        divider
        onTop="first"
        respondTo="container"
        width="fill"
        grow={2}
      />,
    );
    expect(stack().getAttributeNames().sort()).toEqual([
      "class",
      "data-slot",
      "data-testid",
      "style",
    ]);
  });

  it("changes direction with one class for each width given, and with no other", () => {
    render(<Stack data-testid="stack" direction={{ base: "column", md: "row" }} />);
    const { className } = stack();
    // A named class would win over the one that reads the variable.
    expect(stack()).not.toHaveClass("flex-col");
    expect(cssVar(stack(), "--glowyx-direction")).toBe("var(--glowyx-direction-md, column)");
    expect(className).toContain("md:*:[--glowyx-in-row:var(--glowyx-none,)]");
    expect(className).not.toMatch(/(^|\s)(sm|lg|xl):/);
  });

  it("starts as a column where the smallest width has no direction", () => {
    render(<Stack data-testid="stack" direction={{ md: "row" }} align={{ md: "center" }} />);
    expect(cssVar(stack(), "--glowyx-direction")).toBe("var(--glowyx-direction-md, column)");
    expect(cssVar(stack(), "--glowyx-align")).toBe("var(--glowyx-align-md, stretch)");
  });

  it("goes by the container when told so, in everything", () => {
    render(
      <Stack
        data-testid="stack"
        respondTo="container"
        direction={{ md: "row" }}
        gap={{ md: 2 }}
        width={{ md: "fill" }}
      />,
    );
    expect(stack().className).toContain("@min-[48rem]:");
    expect(stack().className).not.toMatch(/(^|\s)md:/);
  });

  it("keeps the start at the start when it is reversed", () => {
    const { rerender } = render(<Stack data-testid="stack" direction="row" reverse />);
    expect(stack()).toHaveClass("flex-row-reverse", "justify-end");
    rerender(<Stack data-testid="stack" direction="row" reverse justify="end" />);
    expect(stack()).toHaveClass("justify-start");
    rerender(<Stack data-testid="stack" direction="row" reverse justify="between" />);
    expect(stack()).toHaveClass("justify-between");
  });

  it("leaves out an alignment from data that isn't one", () => {
    const wrong = { align: "top", justify: { md: "middle" } } as unknown as StackProps;
    render(<Stack data-testid="stack" {...wrong} />);
    expect(stack().className).not.toMatch(/items-|justify-|undefined/);
    render(<Stack {...({ align: { md: "top" }, justify: "middle" } as unknown as StackProps)} />);
  });

  it("merges className last, and keeps the caller's style", () => {
    render(
      <Stack
        data-testid="stack"
        gap={2}
        className="grid gap-9"
        style={{ color: "red", "--glowyx-gap": "1px" } as object}
      />,
    );
    expect(stack()).toHaveClass("gap-9", "grid");
    expect(stack()).not.toHaveClass("flex");
    expect(stack().className).not.toContain("gap-(--glowyx-gap)");
    expect(cssVar(stack(), "--glowyx-gap")).toBe("1px");
    expect(stack().style.color).toBe("red");
  });

  it("lends its classes to another element or component", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Stack ref={ref} direction="row" render={<ul />}>
        <li>One</li>
      </Stack>,
    );
    expect(screen.getByRole("list")).toHaveClass("flex", "flex-row");
    expect(ref.current).toBe(screen.getByRole("list"));
    render(<Stack data-testid="stack" gap={2} padding={3} render={<Card />} />);
    expect(stack()).toHaveClass("bg-card", "gap-(--glowyx-gap)", "p-(--glowyx-padding)");
    expect(stack()).not.toHaveClass("py-6");
  });
});

describe("a divider", () => {
  it("stands between children that exist, out of their fragments", () => {
    render(
      <Stack data-testid="stack" direction="row" divider>
        {null}
        <i>a</i>
        {false}
        <Fragment key="outer">
          <i>b</i>
          <Fragment key="inner">
            {["c", "d"].map((name) => (
              <i key={name}>{name}</i>
            ))}
          </Fragment>
        </Fragment>
        {""}
        text
        {undefined}
      </Stack>,
    );
    expect(order()).toBe("a|b|c|d|text");
  });

  it.each([
    ["no child", null, ""],
    ["one child", <i key="a">a</i>, "a"],
  ])("isn't drawn with %s", (_, children, expected) => {
    render(
      <Stack data-testid="stack" divider>
        {children}
      </Stack>,
    );
    expect(order()).toBe(expected);
  });

  it("can be anything, and is hidden from screen readers", () => {
    render(
      <Stack data-testid="stack" direction="row" divider="/">
        <i>a</i>
        <i>b</i>
      </Stack>,
    );
    expect(stack()).toHaveTextContent("a/b");
    expect(screen.getByText("/")).toHaveAttribute("aria-hidden", "true");
  });

  it.each([null, undefined, false, ""])("isn't drawn for %j", (divider) => {
    render(
      <Stack data-testid="stack" divider={divider}>
        <i>a</i>
        <i>b</i>
      </Stack>,
    );
    expect(order()).toBe("ab");
  });

  it("is an entry in a list, so that the list stays one", async () => {
    const { container } = render(
      <Stack divider render={<ul />}>
        <li>One</li>
        <li>Two</li>
      </Stack>,
    );
    expect(container.querySelectorAll("ul > li")).toHaveLength(3);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it("isn't drawn beside a child out of the flow", () => {
    render(
      <Stack data-testid="stack" divider>
        <LayoutItem place="top-end">x</LayoutItem>
        <i>a</i>
        <LayoutItem place="top-end">y</LayoutItem>
        <i>b</i>
      </Stack>,
    );
    expect(order()).toBe("xay|b");
  });

  it("is no element in a row that wraps, where it could end a line", () => {
    render(
      <Stack data-testid="stack" direction="row" wrap divider gap={{ base: 2, md: 6 }}>
        <i>a</i>
        <i>b</i>
      </Stack>,
    );
    expect(order()).toBe("ab");
    expect(stack().className).toContain("before:bg-border");
    expect(cssVar(stack(), "--glowyx-space")).toBe(
      "var(--glowyx-space-md, calc(var(--spacing, 0.25rem) * 2))",
    );
  });

  it("keeps the state of the children when one comes or goes", () => {
    const list = (names: string[]) => (
      <Stack divider>
        {names.map((name) => (
          <input key={name} aria-label={name} />
        ))}
      </Stack>
    );
    const { rerender } = render(list(["a", "b"]));
    const b = screen.getByLabelText("b");
    rerender(list(["new", "a", "b"]));
    expect(screen.getByLabelText("b")).toBe(b);
  });

  it("keeps the state of the children when the divider itself comes and goes", () => {
    const fields = (props: StackProps) => (
      <Stack {...props}>
        <input aria-label="a" />
        <input aria-label="b" />
      </Stack>
    );
    const { rerender } = render(fields({ divider: false }));
    const b = screen.getByLabelText("b");
    for (const props of [
      { divider: true },
      { divider: true, direction: "row", wrap: true },
      { divider: true, overlap: 2 },
      { divider: true, overlap: 2, onTop: "first" },
      { divider: null },
    ] as const) {
      rerender(fields(props));
      expect(screen.getByLabelText("b"), JSON.stringify(props)).toBe(b);
    }
  });

  it("gives every child a key of its own, whatever fragments they come from", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Stack divider>
        <Fragment key="x">
          <i key="1">a</i>
        </Fragment>
        <Fragment key="y">
          <i key="1">b</i>
          text
        </Fragment>
      </Stack>,
    );
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("overlap", () => {
  it("takes the place of the gap and the divider", () => {
    render(
      <Stack data-testid="stack" overlap={2} gap={6} divider>
        <i>a</i>
        <i>b</i>
      </Stack>,
    );
    expect(order()).toBe("ab");
    expect(stack()).toHaveClass("gap-0");
    expect(stack()).not.toHaveClass("gap-4");
    expect(cssVar(stack(), "--glowyx-gap")).toBe("");
  });

  it("keeps the room between wrapped lines, and the padding beside them", () => {
    render(
      <Stack data-testid="stack" direction="row" wrap overlap="8px" gap="3px" padding="5px" />,
    );
    expect(cssVar(stack(), "--glowyx-row-gap")).toBe("3px");
    expect(cssVar(stack(), "--glowyx-lines")).toBe("calc(5px + 8px)");
  });

  it("puts the first child on top without changing the order or the child's own style", () => {
    render(
      <Stack data-testid="stack" overlap={2} onTop="first">
        <i style={{ color: "red" }}>a</i>
        <Fragment key="more">
          <i>b</i>
        </Fragment>
      </Stack>,
    );
    expect(order()).toBe("ab");
    const [a, b] = Array.from(stack().children) as [HTMLElement, HTMLElement];
    expect(cssVar(a, "--glowyx-z")).toBe("2");
    expect(cssVar(b, "--glowyx-z")).toBe("1");
    expect(a.style.color).toBe("red");
  });
});

describe("Stack, everywhere", () => {
  it("has a props type for a wrapper to take", () => {
    expectTypeOf<StackProps>().toEqualTypeOf<Omit<ComponentProps<typeof Stack>, "ref">>();
    // @ts-expect-error -- a direction that isn't one
    const wrong: StackProps = { direction: "rows" };
    expect(wrong).toBeDefined();
  });

  it("server-renders each of its modes", () => {
    const html = renderToString(
      <Stack direction={{ base: "column", md: "row" }} divider="/" gap={{ base: 0, md: "2vw" }}>
        <Stack overlap={1} onTop="first">
          <i>a</i>
          <i>b</i>
        </Stack>
        <i>c</i>
      </Stack>,
    );
    expect(html).toContain("--glowyx-gap:var(--glowyx-gap-md, 0px)");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <Stack render={<section aria-label="Plan" />} divider>
        <p>One</p>
        <p>Two</p>
      </Stack>,
    );
    await expectNoA11yViolations(container);
  });
});
