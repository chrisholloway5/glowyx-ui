import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { InheritedSetting, type InheritedSettingProps } from "./inherited-setting.js";
import { NumberField } from "./number-field.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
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
    const isOff = (name: string) =>
      expect(screen.getByRole("button", { name })).toHaveAttribute("aria-disabled", "true");
    isOff("Back to Company's");
    rerender(setting({ name: "days", disabled: true, value: { own: false, value: 30 } }));
    isOff("Set our own");
  });

  it("takes a held Enter for one press", () => {
    render(setting());
    const button = screen.getByRole("button", { name: "Set our own" });
    const heard = vi.fn();
    document.body.addEventListener("keydown", heard);
    expect(fireEvent.keyDown(button, { key: "Enter" })).toBe(true);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(fireEvent.keyDown(button, { key: "Enter", repeat: true })).toBe(false);
    expect(heard).toHaveBeenCalledTimes(1);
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

  it("draws no link to an address that runs a script, and still says where it comes from", () => {
    const { container } = render(
      setting({ above: { value: 30, from: "Region", href: " java\tscript:alert(1)" } }),
    );
    expect(container.querySelector("a, [data-slot=inherited-setting-where]")).toBeNull();
    expect(container).toHaveTextContent("Same as Region: 30 days");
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

  it("goes back from one own value to the first one when its form is reset", async () => {
    render(<form data-testid="form">{setting({ defaultValue: { own: true, value: 7 } })}</form>);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "9" } });
    expect(screen.getByRole("spinbutton")).toHaveValue(9);
    screen.getByTestId<HTMLFormElement>("form").reset();
    await vi.waitFor(() => expect(screen.getByRole("spinbutton")).toHaveValue(7));
  });

  it("moves the focus once, and not again with each draw after it", () => {
    const { rerender } = render(setting());
    fireEvent.click(screen.getByRole("button", { name: "Set our own" }));
    expect(screen.getByRole("spinbutton")).toHaveFocus();
    const back = screen.getByRole("button", { name: /^Back to/ });
    back.focus();
    rerender(setting({ above: { value: 31, from: "Company" } }));
    expect(back).toHaveFocus();
  });

  it("isn't locked by null, as an app has it that found no reason", () => {
    render(setting({ locked: null }));
    expect(screen.getByRole("button", { name: "Set our own" })).toBeInTheDocument();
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

  it("doesn't fetch the focus later when the owner said nothing", () => {
    const value = { own: false, value: 30 };
    const { rerender } = render(
      <>
        {setting({ value })}
        <input aria-label="Other" />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Set our own" }));
    act(() => screen.getByLabelText("Other").focus());
    rerender(
      <>
        {setting({ value: { own: true, value: 30 } })}
        <input aria-label="Other" />
      </>,
    );
    expect(screen.getByLabelText("Other")).toHaveFocus();
  });

  it("lets a held Enter write lines in the control", () => {
    render(
      <InheritedSetting
        above={{ value: "a", from: "Company" }}
        format={String}
        defaultValue={{ own: true, value: "a" }}
      >
        {() => <textarea aria-label="Text" />}
      </InheritedSetting>,
    );
    expect(fireEvent.keyDown(screen.getByLabelText("Text"), { key: "Enter", repeat: true })).toBe(
      true,
    );
  });

  it("goes to the chosen one of a group, not to the first", async () => {
    render(
      <InheritedSetting above={{ value: "b", from: "Company" }} format={String}>
        {({ value, onValueChange }) => (
          <RadioGroup
            value={value}
            onValueChange={(next) => onValueChange(next as string)}
            aria-label="Plan"
          >
            <RadioGroupItem value="a" aria-label="A" />
            <RadioGroupItem value="b" aria-label="B" />
          </RadioGroup>
        )}
      </InheritedSetting>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Set our own" }));
    // A radio takes the focus once its group knows of it, on a busy computer a frame later.
    await vi.waitFor(() => expect(screen.getByRole("radio", { name: "B" })).toHaveFocus());
    expect(screen.getByRole("radio", { name: "B" })).toBeChecked();
  });

  it("its buttons say which setting they are about", () => {
    render(setting({ "aria-label": "Days to keep drafts" } as never));
    expect(screen.getByRole("group", { name: "Days to keep drafts" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Set our own" })).toHaveAccessibleDescription(
      /30 days/,
    );
  });

  it("keeps the focus on a button that goes out of use", () => {
    const { rerender } = render(setting());
    const button = screen.getByRole("button", { name: "Set our own" });
    button.focus();
    rerender(setting({ disabled: true }));
    expect(button).not.toHaveAttribute("disabled");
    expect(button).toHaveAttribute("aria-disabled", "true");
  });

  it("the second half of a double press doesn't reach the control", () => {
    const changed = vi.fn();
    render(
      <InheritedSetting
        above={{ value: false, from: "Company" }}
        format={String}
        onValueChange={changed}
      >
        {({ value, onValueChange }) => (
          <button type="button" onClick={() => onValueChange(!value)}>
            Toggle
          </button>
        )}
      </InheritedSetting>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Set our own" }), { detail: 1 });
    changed.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Toggle" }), { detail: 2 });
    expect(changed).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByRole("button", { name: "Toggle" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Toggle" }), { detail: 1 });
    expect(changed).toHaveBeenCalledTimes(1);
    // From then on two quick presses are two.
    fireEvent.click(screen.getByRole("button", { name: "Toggle" }), { detail: 2 });
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it("has no group without a name, and describes a group of choices as a whole, once", async () => {
    const { container, rerender } = render(setting());
    expect(screen.queryByRole("group")).toBeNull();
    rerender(
      <InheritedSetting above={{ value: "b", from: "Company" }} format={String}>
        {({ value, onValueChange }) => (
          <RadioGroup value={value} onValueChange={(next) => onValueChange(next as string)}>
            <RadioGroupItem value="a" aria-label="A" />
            <RadioGroupItem value="b" aria-label="B" />
          </RadioGroup>
        )}
      </InheritedSetting>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Set our own" }));
    await userEvent.click(screen.getByRole("radio", { name: "A" }));
    const id = container.querySelector("[data-slot=inherited-setting-description]")?.id;
    const described = [...container.querySelectorAll(`[aria-describedby~="${id}"]`)];
    expect(described).toEqual([screen.getByRole("radiogroup")]);
  });

  it("describes the control again when the control writes its own description anew", async () => {
    render(setting({ defaultValue: { own: true, value: 5 } }));
    const control = screen.getByRole("spinbutton");
    control.setAttribute("aria-describedby", "error");
    await act(async () => {});
    expect(control.getAttribute("aria-describedby")).toMatch(/^error .+from$/);
  });

  it("waits for an owner who answers later, and for a control that shows itself later", async () => {
    const value = { own: false, value: 30 };
    const { rerender } = render(setting({ value }));
    fireEvent.click(screen.getByRole("button", { name: "Set our own" }));
    await act(() => new Promise((done) => setTimeout(done, 50)));
    rerender(setting({ value: { own: true, value: 30 } }));
    expect(screen.getByRole("spinbutton")).toHaveFocus();
  });
});
