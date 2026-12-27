import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { InheritedSetting, type InheritedSettingProps } from "./inherited-setting.js";
import { NumberField } from "./number-field.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Switch } from "./switch.js";

const days = (value: number) => `${value} days`;
const setting = (props: Partial<InheritedSettingProps<number>> = {}) => (
  <InheritedSetting<number> above={{ value: 30, from: "Company" }} format={days} {...props}>
    {({ value, onValueChange, disabled }) => (
      <input
        aria-label="Days"
        type="number"
        value={value}
        disabled={disabled}
        onChange={(event) => onValueChange(Number(event.target.value))}
      />
    )}
  </InheritedSetting>
);
const posted = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>("input[type=hidden]")?.value;

function Three() {
  const [on, setOn] = useState({ own: false, value: false });
  return (
    <>
      <InheritedSetting
        value={on}
        onValueChange={setOn}
        above={{ value: false, from: "Company" }}
        format={(value) => (value ? "on" : "off")}
      >
        {({ value, onValueChange }) => (
          <Switch aria-label="Mail" checked={value} onCheckedChange={onValueChange} />
        )}
      </InheritedSetting>
      <InheritedSetting above={{ value: "de", from: "Region" }} format={(value) => value}>
        {({ value, onValueChange }) => (
          <Select value={value} onValueChange={(next) => onValueChange(next as string)}>
            <SelectTrigger aria-label="Language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="de">de</SelectItem>
            </SelectContent>
          </Select>
        )}
      </InheritedSetting>
      <InheritedSetting above={{ value: 4, from: "Shop" }} format={(value) => value}>
        {({ value, onValueChange }) => (
          <NumberField
            aria-label="Seats"
            value={value}
            onValueChange={(next) => onValueChange(next ?? 0)}
          />
        )}
      </InheritedSetting>
    </>
  );
}

describe("InheritedSetting", () => {
  it("shows the value from above, moves the focus into the control and back", async () => {
    const onValueChange = vi.fn();
    render(setting({ onValueChange }));
    expect(screen.getByText("Same as Company:", { exact: false })).toHaveTextContent(
      "Same as Company: 30 days",
    );
    await userEvent.click(screen.getByRole("button", { name: "Set our own" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ own: true, value: 30 });
    const control = screen.getByRole("spinbutton", { name: "Days" });
    expect(control).toHaveFocus();
    expect(control).toHaveAccessibleDescription("Own value, not that of Company");
    expect(screen.getByText("Own value")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back to Company's" }));
    expect(screen.getByRole("button", { name: "Set our own" })).toHaveFocus();
  });

  it("shows a new value from above without a word while inherited", () => {
    const { rerender, container } = render(setting());
    rerender(setting({ above: { value: 60, from: "Company" } }));
    expect(container).toHaveTextContent("Same as Company: 60 days");
    expect(screen.queryByText("now has", { exact: false })).not.toBeInTheDocument();
    expect(container.querySelector("[aria-live], [role=status]")).toBeNull();
  });

  it("says the new value from above quietly while one has an own", () => {
    const own = { own: true, value: 30 };
    const { rerender, container } = render(setting({ defaultValue: own }));
    expect(container).not.toHaveTextContent("now has");
    rerender(setting({ defaultValue: own, above: { value: 60, from: "Company" } }));
    expect(container).toHaveTextContent("Company now has 60 days");
    expect(screen.getByRole("spinbutton")).toHaveValue(30);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the mark of an own value that equals the one above", () => {
    render(setting({ defaultValue: { own: true, value: 30 } }));
    expect(screen.getByText("Own value")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Set our own" })).not.toBeInTheDocument();
  });

  it("posts an empty text for inherited, else the value", async () => {
    const { container } = render(setting({ name: "days", serialize: (value) => `P${value}D` }));
    expect(posted(container)).toBe("");
    await userEvent.click(screen.getByRole("button", { name: "Set our own" }));
    expect(posted(container)).toBe("P30D");
  });

  it("posts a text as it is and an object as JSON", () => {
    const posts = (value: unknown) => {
      const view = render(
        <InheritedSetting
          name="x"
          defaultValue={{ own: true, value }}
          above={{ value, from: "Company" }}
          format={() => null}
        >
          {() => null}
        </InheritedSetting>,
      );
      const text = posted(view.container);
      view.unmount();
      return text;
    };
    expect(posts("de")).toBe("de");
    expect(posts({ days: 1 })).toBe('{"days":1}');
  });

  it("moves the focus also where a press gives none, as in Safari", () => {
    render(setting());
    fireEvent.click(screen.getByRole("button", { name: "Set our own" }));
    expect(screen.getByRole("spinbutton")).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Back to Company's" }));
    expect(screen.getByRole("button", { name: "Set our own" })).toHaveFocus();
  });

  it("hands the focus to the control that comes from outside, and describes it once", () => {
    const view = render(setting({ value: { own: false, value: 30 } }));
    act(() => screen.getByRole("button", { name: "Set our own" }).focus());
    view.rerender(setting({ value: { own: true, value: 5 } }));
    expect(screen.getByRole("spinbutton")).toHaveFocus();
    view.rerender(setting({ value: { own: true, value: 6 } }));
    expect(
      screen.getByRole("spinbutton").getAttribute("aria-describedby")?.split(" "),
    ).toHaveLength(1);
  });

  it("lets the control change the value, and takes all out of use when disabled", () => {
    const { container, rerender } = render(setting({ name: "days" }));
    fireEvent.click(screen.getByRole("button", { name: "Set our own" }));
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "9" } });
    expect(posted(container)).toBe("9");
    rerender(setting({ name: "days", disabled: true }));
    expect(screen.getByRole("spinbutton")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Back to Company's" })).toBeDisabled();
    rerender(setting({ name: "days", disabled: true, value: { own: false, value: 30 } }));
    expect(screen.getByRole("button", { name: "Set our own" })).toBeDisabled();
  });

  it("takes a held Enter for one press", () => {
    render(setting());
    const button = screen.getByRole("button", { name: "Set our own" });
    const heard = vi.fn();
    document.body.addEventListener("keydown", heard);
    expect(fireEvent.keyDown(button, { key: "Enter", repeat: true })).toBe(false);
    expect(heard).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(button, { key: "a", repeat: true })).toBe(true);
    expect(heard).toHaveBeenCalledTimes(2);
    document.body.removeEventListener("keydown", heard);
  });

  it("shows where it comes from only where there is something to show", () => {
    const where = (above: InheritedSettingProps<number>["above"]) => {
      const view = render(setting({ above, locked: false }));
      const found = [
        view.container.querySelector("[data-slot=inherited-setting-where]") !== null,
        screen.queryByRole("link") !== null,
        screen.queryByRole("button", { name: "Where it comes from" }) !== null,
      ];
      expect(screen.getByRole("button", { name: "Set our own" })).toBeInTheDocument();
      view.unmount();
      return found;
    };
    expect(where({ value: 1, from: "A" })).toEqual([false, false, false]);
    expect(where({ value: 1, from: "A", chain: [] })).toEqual([false, false, false]);
    expect(where({ value: 1, from: "A", chain: [{ from: "A", value: 1 }] })).toEqual([
      true,
      false,
      true,
    ]);
    expect(where({ value: 1, from: "A", href: "/a" })).toEqual([true, true, false]);
  });

  it("has no button when locked, and posts nothing of its own", () => {
    const { container } = render(
      setting({
        locked: "Set by the company for all",
        defaultValue: { own: true, value: 5 },
        name: "days",
      }),
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Set by the company for all")).toBeInTheDocument();
    expect(container).toHaveTextContent("Same as Company: 30 days");
    expect(posted(container)).toBe("");
  });

  it("lists every level on request", async () => {
    render(
      setting({
        above: {
          value: 30,
          from: "Region",
          href: "/region",
          chain: [
            { from: "Company", value: 30 },
            { from: "Region", value: null },
          ],
        },
      }),
    );
    expect(screen.getByRole("link", { name: "Region" })).toHaveAttribute("href", "/region");
    await userEvent.click(screen.getByRole("button", { name: "Where it comes from" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Regionnot set");
  });

  it("works with a switch, a select and a number field", async () => {
    render(<Three />);
    const press = async () => {
      const [first] = screen.getAllByRole("button", { name: "Set our own" });
      await userEvent.click(first as HTMLElement);
    };
    await press();
    expect(screen.getByRole("switch", { name: "Mail" })).toHaveFocus();
    await press();
    expect(screen.getByRole("combobox", { name: "Language" })).toHaveFocus();
    await press();
    const seats = screen.getByLabelText("Seats");
    expect(seats).toHaveFocus();
    expect(seats).toHaveAccessibleDescription("Own value, not that of Shop");
  });

  it("keeps the focus when the value or the lock is changed from outside", () => {
    const own = { own: true, value: 5 };
    const { rerender, container } = render(setting({ value: own }));
    screen.getByRole("spinbutton").focus();
    rerender(setting({ value: { own: false, value: 30 } }));
    expect(screen.getByRole("button", { name: "Set our own" })).toHaveFocus();
    rerender(setting({ value: { own: false, value: 30 }, locked: "Fixed" }));
    expect(container.firstElementChild).toHaveFocus();
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    expect(renderToString(setting())).toContain("Company");
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <InheritedSetting
        ref={ref}
        className="opacity-90"
        above={{ value: 1, from: "Company" }}
        format={days}
      >
        {() => null}
      </InheritedSetting>,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });

  it("goes back to the common value when its form is reset", async () => {
    const { container } = render(
      <form>
        <InheritedSetting format={String} above={{ value: "a", from: "Company" }} name="theme">
          {() => <input aria-label="Theme" />}
        </InheritedSetting>
        <button type="reset">Reset</button>
      </form>,
    );
    const sent = () => container.querySelector<HTMLInputElement>("[type=hidden]")?.value;
    await userEvent.click(screen.getByRole("button", { name: /^(?!Reset)/ }));
    expect(sent()).toBe("a");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(sent()).toBe(""));
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onKeyDownCapture = vi.fn();
    const { container } = render(
      <InheritedSetting
        format={String}
        above={{ value: "a", from: "Company" }}
        {...{ onFocus, onKeyDown, onKeyDownCapture }}
        aria-label="Ours"
      >
        {() => <input aria-label="Theme" />}
      </InheritedSetting>,
    );
    const part = container.querySelector("[data-slot=inherited-setting]") as HTMLElement;
    expect(part).toHaveAttribute("aria-label", "Ours");
    fireEvent.focus(part);
    fireEvent.keyDown(part, { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyDownCapture).toHaveBeenCalled();
  });
});
