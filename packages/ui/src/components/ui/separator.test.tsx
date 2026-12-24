import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { createRef } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { Separator } from "./separator.js";

describe("Separator", () => {
  it("is a horizontal separator by default", () => {
    render(<Separator />);
    const separator = screen.getByRole("separator");
    expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    expect(separator).toHaveAttribute("data-orientation", "horizontal");
  });

  it("turns vertical", () => {
    render(<Separator orientation="vertical" />);
    const separator = screen.getByRole("separator");
    expect(separator).toHaveAttribute("aria-orientation", "vertical");
    expect(separator).toHaveAttribute("data-orientation", "vertical");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Separator ref={ref} className="bg-primary" />);
    const separator = screen.getByRole("separator");
    expect(ref.current).toBe(separator);
    expect(separator.className).toContain("bg-primary");
    expect(separator.className).not.toMatch(/(^|\s)bg-border(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Separator />);
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual(["separator"]);
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Separator orientation="vertical" />)).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(
      <div>
        <p>Glowyx UI</p>
        <Separator />
        <p>Components you copy or install.</p>
        <div style={{ display: "flex" }}>
          <span>Docs</span>
          <Separator orientation="vertical" />
          <span>GitHub</span>
        </div>
      </div>,
    );
    await expectNoA11yViolations(document.body);
  });
});

/** What version 0.1.0 wrote, but for the variables, which are at their defaults here. */
const plain = (orientation: string) =>
  `<div data-orientation="${orientation}" role="separator" aria-orientation="${orientation}" data-slot="separator" class="[print-color-adjust:exact] forced-colors:bg-[CanvasText] shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch"></div>`;

/** The markup of an element, with its classes by their short names. */
const markup = (element: ReactElement) =>
  renderToStaticMarkup(element).replace(
    / class="([^"]*)"/g,
    (_, classes: string) => ` class="${defaultClasses(classes).join(" ")}"`,
  );

const lines = () => [...document.querySelectorAll("[data-slot=separator-line]")];

describe("Separator without words", () => {
  it("is the line of 0.1.0, markup included", () => {
    expect(markup(<Separator />)).toBe(plain("horizontal"));
    expect(markup(<Separator orientation="vertical" />)).toBe(plain("vertical"));
  });

  it.each([
    ["null", null],
    ["false", false],
    ["an empty string", ""],
    ["an empty list", []],
    ["a list of nothing", [null, "", false]],
  ])("takes %s for no words", (_, children) => {
    expect(markup(<Separator>{children}</Separator>)).toBe(plain("horizontal"));
  });

  it("stays a separator when it is dashed or fades", () => {
    for (const variant of ["dashed", "fade"] as const) {
      const { unmount } = render(<Separator variant={variant} labelPosition="start" />);
      const separator = screen.getByRole("separator");
      expect(separator).toHaveAttribute("data-variant", variant);
      expect(separator).not.toHaveAttribute("data-label-position");
      expect(separator.className).toContain("mask");
      expect(lines()).toHaveLength(0);
      unmount();
    }
  });
});

describe("Separator with words", () => {
  it("is no separator, whose content a screen reader would skip, but text between two lines", () => {
    render(
      <Separator data-testid="root">
        <span>or</span>
      </Separator>,
    );
    expect(screen.queryByRole("separator")).toBeNull();
    const root = screen.getByTestId("root");
    expect(root).not.toHaveAttribute("role");
    expect(root).not.toHaveAttribute("aria-orientation");
    expect(root).toHaveAttribute("data-slot", "separator");
    expect(root).toHaveAttribute("data-orientation", "horizontal");
    expect(root).toHaveAttribute("data-variant", "solid");
    expect(root).toHaveAttribute("data-label-position", "center");
    expect([...root.children].map((el) => el.getAttribute("aria-hidden"))).toEqual([
      "true",
      null,
      "true",
    ]);
    expect(lines()).toHaveLength(2);
  });

  it("counts 0 as a word", () => {
    render(<Separator>{0}</Separator>);
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(lines()).toHaveLength(2);
  });

  it("keeps its element, and the ref to it, when the words come and go", () => {
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(<Separator ref={ref} />);
    const element = ref.current;
    rerender(<Separator ref={ref}>3 new messages</Separator>);
    expect(ref.current).toBe(element);
    expect(element).not.toHaveAttribute("role");
    expect(element).toHaveTextContent("3 new messages");
    rerender(<Separator ref={ref}>{null}</Separator>);
    expect(screen.getByRole("separator")).toBe(element);
    expect(element).toBeEmptyDOMElement();
  });

  it("leaves a short line on the side of the words", () => {
    const short = () => lines().map((line) => line.classList.contains("flex-none"));
    const { rerender } = render(<Separator labelPosition="start">Today</Separator>);
    expect(short()).toEqual([true, false]);
    rerender(<Separator labelPosition="end">Today</Separator>);
    expect(short()).toEqual([false, true]);
    rerender(<Separator>Today</Separator>);
    expect(short()).toEqual([false, false]);
  });

  it("takes className as text or as a function, last, and a style and a render of its own", () => {
    const className = vi.fn(() => "text-foreground");
    render(
      <ul>
        <Separator
          orientation="vertical"
          className={className}
          style={{ opacity: 0.5 }}
          render={<li />}
        >
          or
        </Separator>
      </ul>,
    );
    const root = screen.getByRole("listitem");
    expect(className).toHaveBeenCalledWith({ orientation: "vertical" });
    expect(root).toHaveClass("text-foreground", "flex-col");
    expect(root).not.toHaveClass("text-muted-foreground");
    expect(root).toHaveStyle({ opacity: "0.5" });
  });

  it("lets a role of the caller's stand", () => {
    render(
      <Separator role="group" aria-label="Unread">
        3 new
      </Separator>,
    );
    const group = screen.getByRole("group", { name: "Unread" });
    expect(group).not.toHaveAttribute("aria-orientation");
  });

  it("says which way it runs when the caller makes it a separator all the same", () => {
    render(
      <Separator role="separator" orientation="vertical">
        or
      </Separator>,
    );
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
  });
});
