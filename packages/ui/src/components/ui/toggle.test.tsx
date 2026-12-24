import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { cn } from "cn";
import { Bold } from "lucide-react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Toggle, type ToggleProps, toggleVariants } from "./toggle.js";

const variants = ["default", "outline"] as const;
const sizes = ["sm", "md", "default", "lg", "icon-sm", "icon", "icon-lg"] as const;
const variantsBySizes = variants.flatMap((variant) =>
  sizes.map((size) => [variant, size] as const),
);

// The type checker is what tests this, as in toggle-group.test.tsx.
type Mark = "bold" | "italic";
const typedToggles = [
  <Toggle<Mark> key="bold" value="bold" ref={createRef<HTMLButtonElement>()} />,
  // @ts-expect-error a mark is "bold" or "italic"
  <Toggle<Mark> key="underline" value="underline" />,
];

describe("Toggle", () => {
  it("takes the type of its value", () => {
    render(typedToggles);
    expect(screen.getAllByRole("button")).toHaveLength(2);
    const props: ToggleProps<Mark> = { value: "italic" };
    expect(props).toBeDefined();
  });

  it("is pressed and released with a click, Enter and Space", async () => {
    render(<Toggle>Bold</Toggle>);
    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    toggle.focus();
    await userEvent.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  it("is controlled through pressed and onPressedChange", async () => {
    const onPressedChange = vi.fn();
    render(
      <Toggle pressed={false} onPressedChange={onPressedChange}>
        Bold
      </Toggle>,
    );
    const toggle = screen.getByRole("button", { name: "Bold" });
    await userEvent.click(toggle);
    expect(onPressedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  it("renders data-variant and data-size for default and outline", () => {
    const { rerender } = render(<Toggle>Bold</Toggle>);
    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(toggle).toHaveAttribute("data-variant", "default");
    expect(toggle).toHaveAttribute("data-size", "md");
    rerender(
      <Toggle variant="outline" size="sm">
        Bold
      </Toggle>,
    );
    expect(toggle).toHaveAttribute("data-variant", "outline");
    expect(toggle).toHaveAttribute("data-size", "sm");
  });

  // Same check as buttonVariants: the raw class string must survive cn unchanged.
  it.each(variantsBySizes)("%s %s has no classes that cn would drop", (variant, size) => {
    const raw = toggleVariants({ variant, size }).split(" ").sort();
    expect(cn(toggleVariants({ variant, size })).split(" ").sort()).toEqual(raw);
  });

  // shadcn/ui calls its middle size "default".
  it("takes default as another name for md", () => {
    expect(toggleVariants({ size: "default" })).toBe(toggleVariants({ size: "md" }));
    expect(toggleVariants({ size: "default" })).toBe(toggleVariants());
  });

  // A toggle of the caller's own has no data-slot, so this is what styles.css knows it by.
  it("starts with the class glowyx", () => {
    expect(toggleVariants().split(" ")[0]).toBe("glowyx");
  });

  it("draws its focus ring clear of its fill", () => {
    const classes = toggleVariants().split(" ");
    expect(classes).toContain("focus-visible:ring-offset-2");
    expect(classes).toContain("focus-visible:ring-offset-background");
  });

  it("an icon-only toggle is named by its aria-label", async () => {
    const { container } = render(
      <Toggle size="icon" aria-label="Bold">
        <Bold aria-hidden="true" />
      </Toggle>,
    );
    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Toggle ref={ref} className="h-12">
        Bold
      </Toggle>,
    );
    const toggle = screen.getByRole("button", { name: "Bold" });
    expect(ref.current).toBe(toggle);
    expect(toggle.className).toContain("h-12");
    expect(toggle.className).not.toMatch(/(^|\s)h-10(\s|$)/);
  });

  it("leaves a caller's own padding and press fill alone", () => {
    render(<Toggle className="px-2 active:bg-muted">Bold</Toggle>);
    const { className } = screen.getByRole("button", { name: "Bold" });
    expect(className).toMatch(/(^|\s)px-2(\s|$)/);
    expect(className).not.toMatch(/(^|\s)px-4(\s|$)/);
    expect(className.match(/(^|\s)active:bg-\S+/g)).toEqual([" active:bg-muted"]);
  });

  // The docs tell people to write these.
  it("takes a caller's own pressed border and fills in place of ours", () => {
    const own =
      "data-pressed:border-foreground data-pressed:bg-green-700 data-pressed:hover:bg-green-700 data-pressed:active:bg-green-700";
    render(
      <Toggle defaultPressed className={own}>
        Bold
      </Toggle>,
    );
    const { className } = screen.getByRole("button", { name: "Bold" });
    expect(className).toContain(own);
    expect(className).not.toMatch(/-primary/);
  });

  it("keeps its fills for the pointer and the press while it can be used", () => {
    render(
      <>
        <Toggle>On</Toggle>
        <Toggle disabled className="hover:underline">
          Off
        </Toggle>
      </>,
    );
    const fills = (name: string) =>
      screen.getByRole("button", { name }).className.match(/(?:hover|active):\S+/g);
    expect(fills("On")).toHaveLength(4);
    expect(fills("Off")).toEqual(["hover:underline"]);
  });

  it("merges a className function with the state", () => {
    render(
      <Toggle defaultPressed className={(state) => (state.pressed ? "is-on" : "is-off")}>
        Bold
      </Toggle>,
    );
    expect(screen.getByRole("button", { name: "Bold" }).className).toContain("is-on");
  });

  it("puts data-slot on every part", () => {
    render(<Toggle>Bold</Toggle>);
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("data-slot", "toggle");
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Toggle size="icon" aria-label="Bold">
          <Bold aria-hidden="true" />
        </Toggle>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <Toggle>Not pressed</Toggle>
        <Toggle defaultPressed>Pressed</Toggle>
        <Toggle disabled>Disabled</Toggle>
        <Toggle variant="outline">Outline</Toggle>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
