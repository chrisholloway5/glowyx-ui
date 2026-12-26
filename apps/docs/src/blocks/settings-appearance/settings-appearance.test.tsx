// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsAppearance } from "./settings-appearance";
import * as data from "./settings-appearance-data";
import { settingsOf } from "./settings-appearance-preview";

const { appearance, brands, labels } = data;

/** What the device asks for. */
const device = (...asked: readonly string[]) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: asked.includes(query),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

testSectionContract(SettingsAppearance, {
  landmark: "none",
  level: 2,
  looks: [
    { appearance: { ...appearance, mode: "dark", brand: "teal", text: "largest", clock: "24" } },
    { isEverywhere: null },
    { isEverywhere: false, brands: [] },
  ],
  data,
  addresses: ["theme", "text-size", "motion", "formats"],
  later: [
    ...[labels.contrastByDevice, labels.motionByDevice, labels.whereOff, labels.whereSignedOut],
    ...[labels.wasReset, labels.error, labels.notSaved, labels.again, labels.sample],
    ...Object.values(labels.clocks),
    ...Object.values(labels.weeks),
    ...data.languages.map(({ label }) => label),
    ...brands.map(({ color }) => color),
  ],
});

const radio = (name: string | RegExp) => screen.getByRole("radio", { name });
const window = () => screen.getByRole("img", { name: labels.preview });

it("shows each choice in the small window at once", async () => {
  render(<SettingsAppearance />);
  const user = userEvent.setup();
  expect(window()).toHaveClass("light");
  await user.click(radio(/^Dark/));
  await user.click(radio("Teal"));
  await user.click(radio(labels.texts.large));
  await user.click(radio(labels.densities.compact));
  expect(window()).toHaveClass("dark", "brand-teal", "letters-large", "density-compact");
  expect(screen.getByText(labels.sample)).toBeInTheDocument();
  // A choice never takes the focus away.
  expect(radio(labels.densities.compact)).toHaveFocus();
});

it("names each colour, and has one that is that of the theme", () => {
  render(<SettingsAppearance />);
  for (const { name } of brands) expect(radio(name)).toBeInTheDocument();
  expect(radio(brands[0]?.name ?? "")).toBeChecked();
  expect(settingsOf(appearance).brand).toBeUndefined();
});

describe("what the device asks for", () => {
  it("is on, says so, and can't be turned off here", async () => {
    device("(prefers-contrast: more)", "(prefers-reduced-motion: reduce)");
    const onChange = vi.fn();
    render(<SettingsAppearance onChange={onChange} />);
    const still = screen.getByRole("switch", { name: labels.motion });
    expect(still).toBeChecked();
    expect(still).toHaveAccessibleDescription(labels.motionByDevice);
    await userEvent.setup().click(still);
    expect(still).toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("is followed by a look that goes with the device", () => {
    device("(prefers-color-scheme: dark)");
    render(<SettingsAppearance />);
    expect(window()).toHaveClass("dark");
  });

  it("is never less than that: nothing offers more movement", () => {
    expect(settingsOf({ ...appearance, hasLessMotion: false }).motion).toBe("normal");
    expect(settingsOf({ ...appearance, hasLessMotion: true }).motion).toBe("none");
  });
});

describe("saving", () => {
  it("sends everything that is chosen, and where it is kept", async () => {
    const onChange = vi.fn();
    render(<SettingsAppearance onChange={onChange} />);
    const user = userEvent.setup();
    await user.click(radio(/^Light/));
    expect(onChange).toHaveBeenLastCalledWith(
      { ...appearance, mode: "light" },
      { isEverywhere: true },
    );
    await user.click(screen.getByRole("switch", { name: labels.where }));
    expect(onChange).toHaveBeenLastCalledWith(
      { ...appearance, mode: "light" },
      { isEverywhere: false },
    );
    expect(screen.getByText(labels.whereOff)).toBeInTheDocument();
  });

  it("keeps the look when the server didn't, says so, and tries again", async () => {
    const onChange = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ ok: true });
    render(<SettingsAppearance onChange={onChange} />);
    const user = userEvent.setup();
    await user.click(radio(/^Dark/));
    expect(await screen.findByText(labels.notSaved)).toBeInTheDocument();
    expect(radio(/^Dark/)).toBeChecked();
    await user.click(screen.getByRole("button", { name: labels.again }));
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(labels.notSaved)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: labels.again }));
    await waitFor(() => expect(screen.queryByText(labels.notSaved)).not.toBeInTheDocument());
    expect(onChange).toHaveBeenLastCalledWith(
      { ...appearance, mode: "dark" },
      { isEverywhere: true },
    );
  });

  it("goes by the last choice when an earlier answer comes late", async () => {
    type Said = { ok: true } | { ok: false };
    const answers: ((value: Said) => void)[] = [];
    const onChange = () => new Promise<Said>((resolve) => answers.push(resolve));
    render(<SettingsAppearance onChange={onChange} />);
    const user = userEvent.setup();
    await user.click(radio(/^Dark/));
    await user.click(radio(/^Light/));
    answers[1]?.({ ok: true });
    answers[0]?.({ ok: false });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByText(labels.notSaved)).not.toBeInTheDocument();
  });

  it("goes back to how it was at first", async () => {
    render(<SettingsAppearance appearance={{ ...appearance, mode: "dark" }} onChange={() => {}} />);
    await userEvent.setup().click(screen.getByRole("button", { name: labels.reset }));
    expect(radio(/^Like the device/)).toBeChecked();
    expect(screen.getByText(labels.wasReset)).toBeInTheDocument();
  });
});

it("writes the example as it was chosen", async () => {
  const de = { ...appearance, language: "de-DE", clock: "12" as const, timeZone: "Asia/Tokyo" };
  const { rerender } = render(<SettingsAppearance />);
  expect(screen.getByText(/Thursday, June 18, 2026.*11:30.*\$1,234\.50/)).toBeInTheDocument();
  rerender(<SettingsAppearance appearance={de} />);
  expect(screen.getByText(/Donnerstag, 18\. Juni 2026.*7:30.*1\.234,50/)).toBeInTheDocument();
});
