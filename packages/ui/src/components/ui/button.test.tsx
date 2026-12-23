import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button, buttonVariants } from "./button.js";

const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;

describe("Button", () => {
  it("renders a native button with type=button and default variant/size", () => {
    render(<Button>Save</Button>);
    const b = screen.getByRole("button", { name: "Save" });
    expect(b).toHaveAttribute("type", "button");
    expect(b).toHaveAttribute("data-variant", "default");
    expect(b).toHaveAttribute("data-size", "md");
  });

  it.each(variants.slice(1))("renders the %s variant", (variant) => {
    render(<Button variant={variant}>X</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", variant);
  });

  it.each(["sm", "lg"] as const)("renders the %s size", (size) => {
    render(<Button size={size}>X</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-size", size);
  });

  it.each(["icon-xs", "icon-sm", "icon", "icon-lg"] as const)(
    "%s has room for one icon, so the spinner takes its place",
    (size) => {
      render(
        <Button loading size={size} aria-label="Refresh">
          <svg data-testid="icon" aria-hidden="true" />
        </Button>,
      );
      expect(screen.queryByTestId("icon")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Refresh" }).children).toHaveLength(1);
    },
  );

  it("merges className last so callers can override", () => {
    render(<Button className="bg-red-500">X</Button>);
    const cls = screen.getByRole("button").className;
    expect(cls).toContain("bg-red-500");
    expect(cls).not.toMatch(/(^|\s)bg-primary(\s|$)/);
  });

  it("accepts Base UI's state-function className", () => {
    render(
      <Button disabled className={(state) => (state.disabled ? "is-off" : "is-on")}>
        X
      </Button>,
    );
    expect(screen.getByRole("button").className).toMatch(/(^|\s)is-off(\s|$)/);
  });

  it("forwards its ref to the button element", () => {
    const ref = createRef<HTMLElement>();
    render(<Button ref={ref}>X</Button>);
    expect(ref.current).toBe(screen.getByRole("button"));
  });

  it("while loading: busy, still focusable, ignores clicks, keeps its name", async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Save" });
    expect(b).toHaveAttribute("aria-busy", "true");
    expect(b.querySelector("[data-slot=button-spinner]")).toHaveClass("animate-spin");
    b.focus();
    expect(b).toHaveFocus();
    await userEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders another element through the render prop, keeping button semantics", () => {
    render(
      <Button nativeButton={false} render={<span />}>
        Start
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Start" });
    expect(b.tagName).toBe("SPAN");
    expect(b).toHaveAttribute("data-variant", "default");
  });

  it("styles a real link as a button through buttonVariants", () => {
    render(
      <a href="/start" className={buttonVariants({ variant: "outline" })}>
        Start
      </a>,
    );
    expect(screen.getByRole("link", { name: "Start" }).className).toContain("border-input");
  });

  it("an icon-only button needs and uses aria-label", async () => {
    const { container } = render(
      <Button size="icon" aria-label="Settings">
        <svg aria-hidden="true" />
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("has no axe violations in every variant", async () => {
    const { container } = render(
      <div>
        {variants.map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
