import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { TimeField, type TimeFieldProps } from "./time-field.js";

const part = (name: string) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;
const texts = () =>
  screen.getAllByRole("spinbutton").map((input) => (input as HTMLInputElement).value || "-");

const starts = (props: TimeFieldProps) => (
  <Field validationMode="onBlur">
    <FieldLabel>Starts at</FieldLabel>
    <TimeField locale="en-GB" {...props} />
    <FieldError />
  </Field>
);

it("has the clock of its language, or the one it is given", async () => {
  const { container, rerender } = render(starts({ value: "14:30" }));
  expect(texts()).toEqual(["14", "30"]);
  rerender(starts({ value: "14:30", locale: "en-US" }));
  expect(texts()).toEqual(["02", "30", "PM"]);
  await expectNoA11yViolations(container);
  rerender(starts({ value: "00:30", locale: "en-US", hourCycle: 24 }));
  expect(texts()).toEqual(["00", "30"]);
  rerender(starts({ value: "14:30", locale: "ko-KR" }));
  expect(texts()).toEqual(["오후", "02", "30"]);
});

describe("on a clock to 12", () => {
  it.each([
    ["1215a", "00:15"],
    ["1215p", "12:15"],
    ["1430", "14:30"],
  ])("writes %s as %s", async (keys, value) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(starts({ hourCycle: 12, onValueChange }));
    await user.click(part("hour"));
    await user.keyboard(keys);
    expect(onValueChange).toHaveBeenLastCalledWith(value);
  });

  it("asks for AM or PM", async () => {
    const user = userEvent.setup();
    render(starts({ hourCycle: 12 }));
    await user.click(part("hour"));
    await user.keyboard("930");
    await user.click(document.body);
    expect(await screen.findByText("Enter AM or PM too.")).toBeVisible();
  });
});

describe("steps", () => {
  it("goes to the next quarter from a time between", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(starts({ defaultValue: "14:07", minuteStep: 15, onValueChange }));
    await user.click(part("minute"));
    await user.keyboard("{ArrowUp}{ArrowUp}{ArrowDown}{ArrowDown}");
    expect(onValueChange.mock.calls).toEqual([["14:15"], ["14:30"], ["14:15"], ["14:00"]]);
  });

  it("allows a time between two steps, but not a strict one", async () => {
    const user = userEvent.setup();
    const onInvalid = vi.fn();
    const { rerender } = render(starts({ minuteStep: 15, onInvalid }));
    await user.click(part("hour"));
    await user.keyboard("1432");
    await user.click(document.body);
    expect(onInvalid).not.toHaveBeenCalled();
    rerender(starts({ minuteStep: 15, strictStep: true, onInvalid }));
    await user.click(part("minute"));
    await user.click(document.body);
    expect(onInvalid.mock.calls).toEqual([["step"]]);
    expect(await screen.findByText("Enter a time in steps of 15 minutes.")).toBeVisible();
  });
});

it("accepts limits over midnight, and says both when a time is between them", async () => {
  const user = userEvent.setup();
  render(starts({ min: "22:00", max: "06:00" }));
  for (const [keys, isWrong] of [
    ["2330", false],
    ["0500", false],
    ["1200", true],
  ] as const) {
    await user.click(part("hour"));
    await user.keyboard(keys);
    await user.click(document.body);
    await waitFor(() =>
      expect(Boolean(screen.queryByText("Enter a time from 22:00 to 06:00."))).toBe(isWrong),
    );
  }
});

it("says which end of the day it is outside of", async () => {
  const user = userEvent.setup();
  render(starts({ min: "09:00", max: "17:00", hourCycle: 12, locale: "en-US" }));
  await user.click(part("hour"));
  await user.keyboard("530p");
  await user.click(document.body);
  expect(await screen.findByText(/^Enter 5:00\sPM or earlier\.$/)).toBeVisible();
});

it("reads a pasted 9.30pm", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(starts({ onValueChange }));
  await user.click(part("hour"));
  await user.paste("9.30pm");
  expect(onValueChange.mock.calls).toEqual([["21:30"]]);
});

it("keeps seconds it does not show, until it is emptied", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(starts({ defaultValue: "14:30:05", onValueChange, clearable: true }));
  await user.click(part("minute"));
  await user.keyboard("{ArrowUp}");
  expect(onValueChange).toHaveBeenLastCalledWith("14:31:05");
  await user.click(screen.getByRole("button", { name: "Clear" }));
  await user.keyboard("0800");
  expect(onValueChange).toHaveBeenLastCalledWith("08:00");
});

it("names the zone by its date", () => {
  render(starts({ value: "14:30", timeZone: "Europe/London", date: "2026-07-01" }));
  expect(screen.getByText("BST")).toBeVisible();
});

it("shows hours alone, and seconds", () => {
  const { rerender } = render(starts({ value: "14:00", granularity: "hour" }));
  expect(texts()).toEqual(["14"]);
  rerender(starts({ value: "14:30", granularity: "second" }));
  expect(texts()).toEqual(["14", "30", "00"]);
});
