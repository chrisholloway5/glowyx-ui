import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Toggle } from "./toggle.js";
import { ToggleGroup, type ToggleGroupProps } from "./toggle-group.js";

// The type checker is what tests this: see "keeps the type of its values".
type Mark = "bold" | "italic";
function Marks() {
  const [marks, setMarks] = useState<Mark[]>(["bold"]);
  const [fixed, setFixed] = useState<readonly Mark[]>([]);
  const ref = createRef<HTMLDivElement>();
  const start: Mark[] = ["bold"];
  return (
    <>
      <ToggleGroup ref={ref} multiple value={marks} onValueChange={setMarks} />
      <ToggleGroup value={fixed} onValueChange={(value) => setFixed(value)} />
      <ToggleGroup defaultValue={["bold"]} onValueChange={setMarks} />
      <ToggleGroup defaultValue={["bold"]} onValueChange={(value) => setMarks(value)} />
      <ToggleGroup defaultValue={start} onValueChange={(value) => setMarks(value)} />
      <ToggleGroup onValueChange={(value) => value[0]?.toUpperCase()} />
      <ToggleGroup />
      {/* @ts-expect-error a mark is "bold" or "italic" */}
      <ToggleGroup<Mark> defaultValue={["underline"]} />
      {/* @ts-expect-error the values are strings, not numbers */}
      <ToggleGroup onValueChange={(value) => value[0]?.toFixed()} />
    </>
  );
}

describe("ToggleGroup", () => {
  it("keeps one toggle pressed at a time by default", async () => {
    render(
      <ToggleGroup aria-label="Align">
        <Toggle value="left">Left</Toggle>
        <Toggle value="right">Right</Toggle>
      </ToggleGroup>,
    );
    const left = screen.getByRole("button", { name: "Left" });
    const right = screen.getByRole("button", { name: "Right" });
    await userEvent.click(left);
    expect(left).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(right);
    expect(right).toHaveAttribute("aria-pressed", "true");
    expect(left).toHaveAttribute("aria-pressed", "false");
  });

  it("lets several be pressed when multiple", async () => {
    render(
      <ToggleGroup aria-label="Format" multiple>
        <Toggle value="bold">Bold</Toggle>
        <Toggle value="italic">Italic</Toggle>
      </ToggleGroup>,
    );
    const bold = screen.getByRole("button", { name: "Bold" });
    const italic = screen.getByRole("button", { name: "Italic" });
    await userEvent.click(bold);
    await userEvent.click(italic);
    expect(bold).toHaveAttribute("aria-pressed", "true");
    expect(italic).toHaveAttribute("aria-pressed", "true");
  });

  it("moves focus between its toggles with the arrow keys", async () => {
    render(
      <ToggleGroup aria-label="Align">
        <Toggle value="left">Left</Toggle>
        <Toggle value="right">Right</Toggle>
      </ToggleGroup>,
    );
    screen.getByRole("button", { name: "Left" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: "Right" })).toHaveFocus();
  });

  it("is controlled through value and onValueChange", async () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup aria-label="Align" value={["left"]} onValueChange={onValueChange}>
        <Toggle value="left">Left</Toggle>
        <Toggle value="right">Right</Toggle>
      </ToggleGroup>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Right" }));
    expect(onValueChange).toHaveBeenCalledWith(["right"], expect.anything());
    expect(screen.getByRole("button", { name: "Left" })).toHaveAttribute("aria-pressed", "true");
  });

  it("gives its toggles its variant and size unless they set their own", () => {
    render(
      <ToggleGroup aria-label="Align" variant="outline" size="sm">
        <Toggle value="left" aria-label="Left" />
        <Toggle value="right" aria-label="Right" size="icon-lg" />
      </ToggleGroup>,
    );
    const left = screen.getByRole("button", { name: "Left" });
    expect(left).toHaveAttribute("data-variant", "outline");
    expect(left).toHaveAttribute("data-size", "sm");
    expect(screen.getByRole("button", { name: "Right" })).toHaveAttribute("data-size", "icon-lg");
  });

  it("keeps the type of its values", () => {
    render(<Marks />);
    expect(screen.getAllByRole("group")).toHaveLength(9);
    const props: ToggleGroupProps = { onValueChange: (value: string[]) => value };
    expect(props).toBeDefined();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ToggleGroup ref={ref} aria-label="Align" className="gap-4">
        <Toggle value="left">Left</Toggle>
      </ToggleGroup>,
    );
    const group = screen.getByRole("group", { name: "Align" });
    expect(ref.current).toBe(group);
    expect(group.className).toContain("gap-4");
    expect(group.className).not.toMatch(/(^|\s)gap-1\.5(\s|$)/);
  });

  it("leaves a vertical group's width and alignment to the caller", () => {
    render(
      <ToggleGroup aria-label="Align" orientation="vertical" className="w-full items-center" />,
    );
    const { className } = screen.getByRole("group", { name: "Align" });
    expect(className.split(" ")).toEqual(
      expect.arrayContaining(["flex-col", "w-full", "items-center"]),
    );
    expect(className).not.toContain("w-fit");
  });

  it("puts data-slot on every part", () => {
    render(
      <ToggleGroup aria-label="Align">
        <Toggle value="left">Left</Toggle>
      </ToggleGroup>,
    );
    expect(screen.getByRole("group", { name: "Align" })).toHaveAttribute(
      "data-slot",
      "toggle-group",
    );
    expect(screen.getByRole("button", { name: "Left" })).toHaveAttribute("data-slot", "toggle");
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <ToggleGroup aria-label="Align" variant="outline">
          <Toggle value="left">Left</Toggle>
          <Toggle value="right">Right</Toggle>
        </ToggleGroup>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <ToggleGroup aria-label="Align" defaultValue={["left"]}>
          <Toggle value="left">Left</Toggle>
          <Toggle value="right">Right</Toggle>
          <Toggle value="justify" disabled>
            Justify
          </Toggle>
        </ToggleGroup>
        <ToggleGroup aria-label="Format" multiple orientation="vertical">
          <Toggle value="bold">Bold</Toggle>
          <Toggle value="italic">Italic</Toggle>
        </ToggleGroup>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
