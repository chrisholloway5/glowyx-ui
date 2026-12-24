import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ModelSetting,
  type ModelSettingEntry,
  ModelSettings,
  type ModelSettingsProps,
  ModelSettingsReset,
} from "./model-settings.js";

const temperature: ModelSettingEntry = {
  id: "temperature",
  label: "Temperature",
  type: "range",
  min: 0,
  max: 2,
  step: 0.1,
  default: 1,
  description: "Low is steady, high is surprising.",
};
const topP: ModelSettingEntry = {
  id: "top_p",
  label: "Top P",
  type: "range",
  min: 0,
  max: 1,
  step: 0.05,
  default: 1,
};
const tokens: ModelSettingEntry = {
  id: "max_tokens",
  label: "Longest answer",
  type: "number",
  min: 1,
  max: 8000,
  default: 1024,
};
const search: ModelSettingEntry = { id: "search", label: "Web search", type: "switch" };
const effort: ModelSettingEntry = {
  id: "effort",
  label: "Effort",
  type: "choice",
  options: [
    { value: "low", label: "Low" },
    { value: "high", label: "High" },
  ],
  default: "high",
};
const stop: ModelSettingEntry = { id: "stop", label: "Stop words", type: "words", max: 3 };

const setup = (props: Partial<ModelSettingsProps> & { settings: ModelSettingEntry[] }) => {
  const onValueChange = vi.fn();
  const view = (more: Partial<ModelSettingsProps> = {}) => (
    <ModelSettings locale="en-US" onValueChange={onValueChange} {...props} {...more} />
  );
  const { rerender, container } = render(view());
  return {
    onValueChange,
    container,
    last: () => onValueChange.mock.lastCall?.[0],
    again: (more: Partial<ModelSettingsProps>) => rerender(view(more)),
  };
};

/** An owner that keeps the value. */
function Kept({ start = {}, onValueChange, ...props }: ModelSettingsProps & { start?: object }) {
  const [value, setValue] = useState<Record<string, unknown>>({ ...start });
  return (
    <ModelSettings
      locale="en-US"
      {...props}
      value={value}
      onValueChange={(next, details) => {
        setValue(next);
        onValueChange?.(next, details);
      }}
    />
  );
}

const number = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
/** Base UI hides a thumb until it has measured it, and jsdom measures nothing: so not by its role. */
const slider = (name: string) => {
  const input = row(name).querySelector<HTMLInputElement>("input[type=range]");
  const label = document.getElementById(input?.getAttribute("aria-labelledby") ?? "");
  expect(label).toHaveTextContent(name);
  return input as HTMLInputElement;
};
const button = (name: string) => screen.getByRole("button", { name });
const row = (name: string) =>
  screen
    .getByText(name, { selector: "[data-slot=field-label]" })
    .closest<HTMLElement>("[data-slot=model-setting]") as HTMLElement;

afterEach(() => vi.useRealTimers());

describe("ModelSettings", () => {
  it("leaves what nobody has touched out of the value, and shows its default", () => {
    const { onValueChange } = setup({
      settings: [
        temperature,
        tokens,
        search,
        effort,
        { id: "style", label: "Style", type: "choice", options: [{ value: "a", label: "Plain" }] },
      ],
    });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(row("Temperature")).toHaveAttribute("data-state", "default");
    expect(within(row("Temperature")).getByText("Default")).toBeInTheDocument();
    expect(number("Temperature")).toHaveValue("");
    expect(number("Temperature")).toHaveAttribute("placeholder", "1");
    expect(slider("Temperature")).toHaveAttribute("aria-valuetext", "Default, 1");
    expect(number("Longest answer")).toHaveAttribute("placeholder", "1,024");
    // The word stands beside it, once, and leaves the room to the choice.
    expect(screen.getByRole("combobox", { name: "Effort" })).toHaveTextContent(/^High$/);
    expect(within(row("Effort")).getByText("Default")).toBeInTheDocument();
    expect(within(row("Style")).getAllByText("Default")).toHaveLength(1);
    expect(screen.getByRole("combobox", { name: "Style" })).toHaveTextContent("Default");
  });

  it("keeps slider and number the same, and has only what was set in the value", () => {
    const { last } = setup({ settings: [temperature, topP] });
    fireEvent.change(slider("Temperature"), { target: { value: "0.7" } });
    expect(last()).toEqual({ temperature: 0.7 });
    expect(number("Temperature")).toHaveValue("0.7");
    expect(slider("Temperature")).toHaveAttribute("aria-valuetext", "0.7");
    // What equals the default is still set.
    fireEvent.change(slider("Temperature"), { target: { value: "1" } });
    expect(last()).toEqual({ temperature: 1 });
  });

  it("takes the key out with the cross, and gives the focus to the control", async () => {
    const { last, onValueChange } = setup({
      settings: [temperature, topP],
      defaultValue: { temperature: 1.4, top_p: 0.5 },
    });
    await userEvent.click(button("Set Temperature back to default"));
    expect(last()).toEqual({ top_p: 0.5 });
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ reason: "reset" });
    expect(row("Temperature")).toHaveAttribute("data-state", "default");
    expect(slider("Temperature")).toHaveFocus();
  });

  it("goes to the nearest step when typing ends", async () => {
    const { last } = setup({ settings: [temperature] });
    await userEvent.type(number("Temperature"), "0.55");
    await userEvent.tab();
    expect(last()).toEqual({ temperature: 0.6 });
    expect(number("Temperature")).toHaveValue("0.6");
    // The same number again, though the value doesn't change.
    await userEvent.clear(number("Temperature"));
    await userEvent.type(number("Temperature"), "9");
    await userEvent.tab();
    expect(last()).toEqual({ temperature: 2 });
    expect(number("Temperature")).toHaveValue("2");
  });

  it("takes a plain number as it is typed, but for decimals it can't have", async () => {
    const { last } = setup({ settings: [{ ...tokens, step: 256 }] });
    const box = number("Longest answer");
    await userEvent.type(box, "4096");
    await userEvent.tab();
    expect(last()).toEqual({ max_tokens: 4096 });
    await userEvent.clear(box);
    await userEvent.type(box, "100.6");
    await userEvent.tab();
    expect(last()).toEqual({ max_tokens: 101 });
    await userEvent.click(button("Set Longest answer back to default"));
    act(() => box.focus());
    await userEvent.keyboard("{ArrowUp}");
    expect(last()).toEqual({ max_tokens: 1280 });
  });

  it("goes back to the default when the number is emptied", async () => {
    const { last } = setup({ settings: [tokens], defaultValue: { max_tokens: 50 } });
    await userEvent.clear(number("Longest answer"));
    await userEvent.tab();
    expect(last()).toEqual({});
    expect(row("Longest answer")).toHaveAttribute("data-state", "default");
  });

  it("steps on from the default and not from 0", async () => {
    const { last } = setup({ settings: [temperature, tokens] });
    act(() => number("Temperature").focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(last()).toEqual({ temperature: 0.9 });
    fireEvent.click(within(row("Longest answer")).getByRole("button", { name: "Increase" }));
    expect(last()).toEqual({ temperature: 0.9, max_tokens: 1025 });
  });

  it("sets a switch and a choice", async () => {
    const { last } = setup({ settings: [search, effort] });
    await userEvent.click(screen.getByRole("switch", { name: "Web search" }));
    expect(last()).toEqual({ search: true });
    await userEvent.click(screen.getByRole("combobox", { name: "Effort" }));
    await userEvent.click(await screen.findByRole("option", { name: "Low" }));
    expect(last()).toEqual({ search: true, effort: "low" });
  });

  it("holds words, with a line break written out", async () => {
    const { last } = setup({ settings: [stop] });
    const box = number("Stop words");
    await userEvent.type(box, "END{Enter}\\n\\n{Enter}END{Enter}");
    expect(last()).toEqual({ stop: ["END", "\n\n"] });
    expect(screen.getByText("\\n\\n")).toBeInTheDocument();
    // What stands there when somebody goes on counts too.
    await userEvent.type(box, "###");
    await userEvent.tab();
    expect(last()).toEqual({ stop: ["END", "\n\n", "###"] });
    expect(box).toHaveAttribute("readonly");
    expect(box).toHaveAttribute("placeholder", "3 are the most");
    for (const name of ["END", "\\n\\n", "###"]) await userEvent.click(button(`Remove ${name}`));
    expect(last()).toEqual({});
    expect(box).toHaveFocus();
  });

  it("clears the setting that another one excludes, and says so", () => {
    vi.useFakeTimers();
    const { last, container } = setup({
      settings: [temperature, { ...topP, excludes: "temperature" }],
      defaultValue: { top_p: 0.5 },
    });
    // It holds both ways.
    fireEvent.change(slider("Temperature"), { target: { value: "0.7" } });
    expect(last()).toEqual({ temperature: 0.7 });
    const words = "Top P is back at its default: it can't go together with Temperature";
    expect(within(row("Top P")).getByText(words)).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(700));
    expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent(words);
    fireEvent.change(slider("Top P"), { target: { value: "0.3" } });
    expect(last()).toEqual({ top_p: 0.3 });
    expect(within(row("Top P")).queryByText(words)).toBeNull();
  });

  it.each([
    ["on its own", ModelSettings],
    ["with an owner", Kept],
  ])("never sends two that exclude each other, also when both come back, %s", (_, Settings) => {
    const onValueChange = vi.fn();
    const start = { temperature: 0.5, top_p: 0.3 };
    const alone = [temperature, topP];
    const draw = (settings: ModelSettingEntry[]) => (
      <Settings
        locale="en-US"
        {...(Settings === Kept ? { start } : { defaultValue: start })}
        settings={settings}
        onValueChange={onValueChange}
      />
    );
    const { rerender } = render(draw(alone));
    rerender(draw([temperature, { ...topP, excludes: "temperature" }]));
    expect(onValueChange.mock.calls).toEqual([[{ temperature: 0.5 }, { reason: "settings" }]]);
    const words = "Top P is back at its default: it can't go together with Temperature";
    expect(within(row("Top P")).getByText(words)).toBeInTheDocument();
    // It doesn't come up again behind the back of whoever takes the other one back.
    fireEvent.click(button("Set Temperature back to default"));
    expect(onValueChange).toHaveBeenLastCalledWith({}, { reason: "reset" });
    expect(row("Top P")).toHaveAttribute("data-state", "default");
    rerender(draw(alone));
    expect(row("Top P")).toHaveAttribute("data-state", "default");
  });

  describe.each([
    ["on its own", ModelSettings],
    ["with an owner", Kept],
  ])("after a change of model, %s", (_, Settings) => {
    const start = { temperature: 1.8, search: true };
    const small = [{ ...temperature, max: 1 } as ModelSettingEntry, effort];

    it("holds a value within the limits, leaves out the rest, and brings both back", () => {
      const onValueChange = vi.fn();
      const draw = (settings: ModelSettingEntry[]) => (
        <Settings
          locale="en-US"
          {...(Settings === Kept ? { start } : { defaultValue: start })}
          settings={settings}
          onValueChange={onValueChange}
        />
      );
      const { rerender } = render(draw([temperature, search]));
      expect(onValueChange).not.toHaveBeenCalled();
      rerender(draw(small));
      expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
        { temperature: 1 },
        { reason: "settings" },
      );
      expect(number("Temperature")).toHaveValue("1");
      expect(screen.getByText("1.8 is outside the limits, so 1 is used")).toBeInTheDocument();
      rerender(draw([temperature, search]));
      expect(onValueChange).toHaveBeenLastCalledWith(start, { reason: "settings" });
      expect(screen.getByRole("switch")).toBeChecked();
      expect(screen.queryByText(/outside/)).toBeNull();
    });
  });

  it("follows an owner who changes or refuses", async () => {
    const { again, last } = setup({ settings: [temperature, topP], value: { temperature: 0.2 } });
    fireEvent.change(slider("Temperature"), { target: { value: "0.7" } });
    expect(last()).toEqual({ temperature: 0.7 });
    expect(number("Temperature")).toHaveValue("0.2");
    again({ value: { top_p: 0.4 } });
    expect(row("Temperature")).toHaveAttribute("data-state", "default");
    expect(number("Top P")).toHaveValue("0.4");
  });

  it("tells an owner whose new value is outside the limits, once", () => {
    const { again, onValueChange } = setup({ settings: [temperature], value: {} });
    again({ value: { temperature: 5 } });
    expect(number("Temperature")).toHaveValue("2");
    expect(onValueChange.mock.calls).toEqual([[{ temperature: 2 }, { reason: "settings" }]]);
    // One that doesn't listen isn't asked for ever.
    again({ value: { temperature: 5 } });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    again({ value: { temperature: 2 } });
    again({ value: { temperature: 5 } });
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("shows a setting that isn't available with its reason, and doesn't send it", () => {
    const { onValueChange } = setup({
      settings: [{ ...temperature, unavailable: "Fixed while the model thinks." }],
      defaultValue: { temperature: 0.5 },
    });
    expect(onValueChange).toHaveBeenCalledWith({}, { reason: "settings" });
    expect(number("Temperature")).toBeDisabled();
    expect(slider("Temperature")).toBeDisabled();
    expect(number("Temperature")).toHaveAccessibleDescription(/Fixed while the model thinks\./);
  });

  it("sets everything back, and keeps the focus on the button", async () => {
    const { last } = setup({
      settings: [temperature, search],
      defaultValue: { temperature: 0.5, search: true, other: 1 },
    });
    await userEvent.click(button("Reset all"));
    expect(last()).toEqual({});
    expect(button("Reset all")).toHaveFocus();
    expect(button("Reset all")).toHaveAttribute("aria-disabled", "true");
  });

  it("draws an order of your own, and nothing for a setting the model lacks", () => {
    render(
      <ModelSettings settings={[temperature, search]}>
        <ModelSetting id="search" />
        <ModelSetting id="unknown" />
        <ModelSettingsReset>Start again</ModelSettingsReset>
      </ModelSettings>,
    );
    expect(document.querySelectorAll("[data-slot=model-setting]")).toHaveLength(1);
    expect(button("Start again")).toBeInTheDocument();
  });

  it("can be disabled as a whole", () => {
    setup({
      settings: [temperature, search, stop],
      disabled: true,
      defaultValue: { search: true },
    });
    for (const control of [slider("Temperature"), number("Stop words")])
      expect(control).toBeDisabled();
    expect(button("Set Web search back to default")).toBeDisabled();
  });

  it("renders on a server and in strict mode, with a ref and props of its own", () => {
    expect(renderToString(<ModelSettings settings={[temperature]} />)).toContain("Temperature");
    const ref = { current: null as HTMLElement | null };
    render(
      <StrictMode>
        <ModelSettings ref={ref} settings={[temperature]} id="own" className="max-w-sm" />
      </StrictMode>,
    );
    expect(ref.current).toHaveAttribute("id", "own");
    expect(ref.current).toHaveAccessibleName("Model settings");
    expect(ref.current).toHaveClass("max-w-sm");
  });
});
