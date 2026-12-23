import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { cloneElement, createRef, type FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button, type ButtonProps, buttonVariants } from "./button.js";
import { Menu, MenuTrigger } from "./menu.js";

const variants = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;
const iconSizes = ["icon-xs", "icon-sm", "icon", "icon-lg"] as const;

/** An icon button named the way much shadcn/ui code does it: by text that only screen readers read. */
function RemoveRow(props: ButtonProps) {
  return (
    <Button {...props}>
      <svg aria-hidden="true" />
      <span className="sr-only">Remove row</span>
    </Button>
  );
}

/** Text from a component, as translation libraries give it. */
function Translated({ text }: { text: string }) {
  return text;
}

/** Puts nested font elements in place of each text node, as Chrome's page translation does. */
function translate(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const text of texts) {
    const outer = document.createElement("font");
    outer.appendChild(document.createElement("font")).textContent = text.data;
    text.replaceWith(outer);
  }
}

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

  it.each(iconSizes)("%s has room for one icon, so the spinner takes its place", (size) => {
    render(
      <Button loading size={size} aria-label="Refresh">
        <svg data-testid="icon" aria-hidden="true" />
      </Button>,
    );
    const b = screen.getByRole("button", { name: "Refresh" });
    const label = b.querySelector("[data-slot=button-label]");
    expect(label).toHaveClass("sr-only");
    expect(label).toContainElement(screen.getByTestId("icon"));
    expect(Array.from(b.children, (el) => el.getAttribute("data-slot"))).toEqual([
      "button-label",
      "button-spinner",
    ]);
  });

  it.each(iconSizes)("%s named by hidden text keeps that name while it loads", async (size) => {
    const { container, rerender } = render(<RemoveRow size={size} />);
    const b = screen.getByRole("button", { name: "Remove row" });
    b.focus();
    rerender(<RemoveRow size={size} loading />);
    expect(screen.getByRole("button", { name: "Remove row" })).toBe(b);
    expect(b).toHaveFocus();
    await expectNoA11yViolations(container);
    rerender(<RemoveRow size={size} />);
    expect(screen.getByRole("button", { name: "Remove row" })).toBe(b);
    expect(b.querySelector("[data-slot=button-label]")).toHaveClass("contents");
  });

  // A page translator swaps each text node for elements of its own, so React can't find the node
  // again: putting the spinner before it, or taking it out, would throw and take the page down.
  it.each([
    ["text", <Button key="b">Save</Button>],
    [
      "an icon and text",
      <Button key="b">
        <svg aria-hidden="true" />
        Save
      </Button>,
    ],
    [
      "an icon size with text",
      <Button key="b" size="icon">
        OK
      </Button>,
    ],
    [
      "an icon size with an icon and text",
      <Button key="b" size="icon">
        <svg aria-hidden="true" />
        {3}
      </Button>,
    ],
    ["an icon size with hidden text", <RemoveRow key="b" size="icon" />],
    [
      "an icon size with text from a component",
      <Button key="b" size="icon">
        <svg aria-hidden="true" />
        <Translated text="EN" />
      </Button>,
    ],
    [
      "an icon size with text in a fragment",
      <Button key="b" size="icon">
        <>EN</>
      </Button>,
    ],
  ])("starts and stops loading on a page the browser has translated: %s", (_name, button) => {
    const { rerender } = render(button);
    const b = screen.getByRole("button");
    const name = b.textContent;
    translate(b);
    rerender(cloneElement(button, { loading: true }));
    expect(b.querySelector("[data-slot=button-spinner]")).toBeInTheDocument();
    expect(b).toHaveTextContent(name ?? "");
    rerender(button);
    expect(b.querySelector("[data-slot=button-spinner]")).toBeNull();
    expect(b).toHaveTextContent(name ?? "");
  });

  it.each(["md", "icon"] as const)("%s keeps what is inside mounted while it loads", (size) => {
    const mounted = vi.fn();
    const ref = (node: HTMLElement | null) => {
      if (node) mounted();
    };
    const content = <span ref={ref}>1</span>;
    const { rerender } = render(<Button size={size}>{content}</Button>);
    for (const loading of [true, false]) {
      rerender(
        <Button size={size} loading={loading}>
          {content}
        </Button>,
      );
    }
    expect(mounted).toHaveBeenCalledTimes(1);
  });

  it("shows the spinner ahead of the label, though it comes after it in the markup", () => {
    render(<Button loading>Save</Button>);
    const b = screen.getByRole("button", { name: "Save" });
    expect(b.lastElementChild).toHaveAttribute("data-slot", "button-spinner");
    expect(b.lastElementChild).toHaveClass("-order-1");
  });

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

  it("gives a disabled or loading button no hover or pressed look", () => {
    const { rerender } = render(<Button variant="secondary">Save</Button>);
    const b = screen.getByRole("button");
    const look = () => b.className.split(" ").filter((name) => /^(hover|active):/.test(name));
    expect(look()).toHaveLength(2);
    for (const props of [{ disabled: true }, { loading: true }]) {
      rerender(
        <Button variant="secondary" {...props}>
          Save
        </Button>,
      );
      expect(look()).toEqual([]);
    }
    // The caller's own classes stay: they may be there for just this.
    rerender(
      <Button disabled className="hover:bg-red-500">
        Save
      </Button>,
    );
    expect(look()).toEqual(["hover:bg-red-500"]);
  });

  it("a menu's disabled trigger has no hover or pressed look either", () => {
    render(
      <Menu>
        <MenuTrigger disabled render={<Button />}>
          Actions
        </MenuTrigger>
      </Menu>,
    );
    expect(screen.getByRole("button").className).not.toMatch(/(^|\s)(hover|active):/);
  });

  it("the caller's own hover and pressed fills replace ours", () => {
    render(<Button className="bg-red-500 hover:bg-red-600 active:bg-red-700">X</Button>);
    const fills = screen.getByRole("button").className.split(" ");
    expect(fills.filter((name) => /^(hover:|active:)?bg-/.test(name))).toEqual([
      "bg-red-500",
      "hover:bg-red-600",
      "active:bg-red-700",
    ]);
  });

  it("submits its form only with type=submit", async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button>Preview</Button>
        <Button type="submit">Save</Button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Preview" }));
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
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
