import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import { Label } from "./label.js";
import { Switch } from "./switch.js";

function Owned() {
  const [on, setOn] = useState(true);
  return <Switch aria-label="Wi-Fi" name="wifi" checked={on} onCheckedChange={setOn} />;
}

describe("Switch", () => {
  it("turns on and off with a click and with Space", async () => {
    render(<Switch aria-label="Wi-Fi" />);
    const toggle = screen.getByRole("switch", { name: "Wi-Fi" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("is controlled through checked and onCheckedChange", async () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Wi-Fi" checked={false} onCheckedChange={onCheckedChange} />);
    const toggle = screen.getByRole("switch", { name: "Wi-Fi" });
    await userEvent.click(toggle);
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(toggle).toHaveAttribute("aria-checked", "false");
  });

  it("toggles from an enclosing Label", async () => {
    render(
      <Label>
        <Switch /> Wi-Fi
      </Label>,
    );
    await userEvent.click(screen.getByText("Wi-Fi"));
    expect(screen.getByRole("switch", { name: "Wi-Fi" })).toHaveAttribute("aria-checked", "true");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<Switch ref={ref} aria-label="Wi-Fi" className="h-8" />);
    const toggle = screen.getByRole("switch", { name: "Wi-Fi" });
    expect(ref.current).toBe(toggle);
    expect(toggle.className).toContain("h-8");
    expect(toggle.className).not.toMatch(/(^|\s)h-6(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Switch aria-label="Wi-Fi" />);
    const toggle = screen.getByRole("switch", { name: "Wi-Fi" });
    expect(toggle).toHaveAttribute("data-slot", "switch");
    expect(toggle.querySelector("[data-slot=switch-thumb]")).not.toBeNull();
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Label>
          <Switch /> Airplane mode
        </Label>,
      ),
    ).not.toThrow();
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <Switch aria-label="Wi-Fi" name="wifi" defaultChecked />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("wifi")).toBe("on");
  });

  it("starts again from its default when its form resets, and submits what it shows", async () => {
    const { container } = render(
      <form>
        <Switch aria-label="On" name="on" defaultChecked />
        <Switch aria-label="Off" name="off" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const toggle = (name: string) => screen.getByRole("switch", { name });
    await userEvent.click(toggle("On"));
    await userEvent.click(toggle("Off"));
    expect([...new FormData(form).keys()]).toEqual(["off"]);
    await act(async () => form.reset());
    expect(toggle("On")).toBeChecked();
    expect(toggle("Off")).not.toBeChecked();
    expect([...new FormData(form).keys()]).toEqual(["on"]);
    expect(toggle("Off")).toHaveFocus();
  });

  it("stays as its owner has it when its form resets, and submits that", async () => {
    const { container } = render(
      <form>
        <Owned />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await userEvent.click(screen.getByRole("switch"));
    await act(async () => form.reset());
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(new FormData(form).has("wifi")).toBe(false);
  });

  it("is named and described inside a Field", () => {
    render(
      <Field>
        <FieldLabel>
          <Switch /> Wi-Fi
        </FieldLabel>
        <FieldDescription>Joins known networks automatically.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("switch", { name: "Wi-Fi" })).toHaveAccessibleDescription(
      "Joins known networks automatically.",
    );
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Switch aria-label="Off" />
        <Switch aria-label="On" defaultChecked />
        <Switch aria-label="Disabled" disabled />
      </>,
    );
    await expectNoA11yViolations(container);
  });

  it("takes no children: its text goes in a label", () => {
    // @ts-expect-error The track draws only its thumb, so the text would be lost.
    render(<Switch aria-label="Wi-Fi">Wi-Fi</Switch>);
    expect(screen.getByRole("switch")).toHaveTextContent("");
  });
});
