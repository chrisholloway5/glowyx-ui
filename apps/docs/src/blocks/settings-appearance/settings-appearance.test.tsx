// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsAppearance, type SettingsAppearanceProps } from "./settings-appearance";
import * as data from "./settings-appearance-data";
import { lookOf, settingsOf } from "./settings-appearance-preview";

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
      { isEverywhere: true, change: { mode: "light" }, earlier: expect.any(Promise) },
    );
    await user.click(screen.getByRole("switch", { name: labels.where }));
    // It moves to another place, so all of it is new there.
    const all = { ...appearance, mode: "light" };
    expect(onChange).toHaveBeenLastCalledWith(all, {
      isEverywhere: false,
      change: all,
      earlier: expect.any(Promise),
    });
    expect(screen.getByText(labels.whereOff)).toBeInTheDocument();
  });

  it("sends with the next choice what the server hasn't taken yet, and no more once it has", async () => {
    const onChange = vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValue({ ok: true });
    render(<SettingsAppearance onChange={onChange} />);
    const user = userEvent.setup();
    await user.click(radio(/^Dark/));
    await screen.findByText(labels.notSaved);
    await user.click(radio("Teal"));
    expect(onChange.mock.lastCall?.[1].change).toEqual({ mode: "dark", brand: "teal" });
    await waitFor(() => expect(screen.queryByText(labels.notSaved)).toBeNull());
    await user.click(radio(labels.texts.large));
    expect(onChange.mock.lastCall?.[1].change).toEqual({ text: "large" });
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
      { isEverywhere: true, change: { mode: "dark" }, earlier: expect.any(Promise) },
    );
  });

  it("keeps the button there while it saves again, then says that it worked", async () => {
    let answer = (_: { ok: true }) => {};
    const onChange = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockImplementation(() => new Promise((resolve) => (answer = resolve)));
    render(<SettingsAppearance onChange={onChange} />);
    const user = userEvent.setup();
    await user.click(radio(/^Dark/));
    const again = await screen.findByRole("button", { name: labels.again });
    await user.click(again);
    expect(again).toBeInTheDocument();
    expect(again).toHaveFocus();
    await user.click(again);
    expect(onChange).toHaveBeenCalledTimes(2);
    await act(async () => answer({ ok: true }));
    expect(await screen.findByText(labels.saved)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: labels.again })).toBeNull();
    // Not on "Back to how it was at first", where one more Enter would undo it all.
    expect(screen.getByRole("region", { name: labels.where })).toHaveFocus();
  });

  it.each([
    [{ ok: false, message: "The account is closed." }, "The account is closed."],
    [{ ok: false, errors: { timeZone: "No such zone." } }, "No such zone."],
    [{ ok: false, retryAfter: 30 }, labels.wait],
  ])("says why it wasn't kept: %o", async (answer, why) => {
    render(<SettingsAppearance onChange={vi.fn().mockResolvedValue(answer)} />);
    await userEvent.setup().click(radio(/^Dark/));
    expect(await screen.findByText(why)).toBeInTheDocument();
  });

  it("shows a second choice at once, and says when it is its turn to be sent", async () => {
    const applied: string[] = [];
    const sent: string[] = [];
    const answers: (() => void)[] = [];
    const onChange: NonNullable<SettingsAppearanceProps["onChange"]> = async (next, where) => {
      applied.push(next.mode);
      await where.earlier;
      sent.push(next.mode);
      await new Promise<void>((resolve) => answers.push(resolve));
    };
    render(<SettingsAppearance onChange={onChange} />);
    const user = userEvent.setup();
    await user.click(radio(/^Dark/));
    await user.click(radio(/^Light/));
    expect(applied).toEqual(["dark", "light"]);
    expect(sent).toEqual(["dark"]);
    await act(async () => answers[0]?.());
    expect(sent).toEqual(["dark", "light"]);
  });

  it("lets the next choice go out when no answer comes to the one before", async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const sent: string[] = [];
    const onChange: NonNullable<SettingsAppearanceProps["onChange"]> = async (next, where) => {
      await where.earlier;
      sent.push(next.mode);
      await new Promise(() => {});
    };
    render(<SettingsAppearance onChange={onChange} />);
    fireEvent.click(radio(/^Dark/));
    fireEvent.click(radio(/^Light/));
    await act(() => vi.advanceTimersByTimeAsync(19_000));
    expect(sent).toEqual(["dark"]);
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(sent).toEqual(["dark", "light"]);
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

  it("goes all the way back, also where another tab has changed what this one doesn't know", async () => {
    const onChange = vi.fn();
    render(<SettingsAppearance onChange={onChange} />);
    await userEvent.setup().click(screen.getByRole("button", { name: labels.reset }));
    expect(onChange.mock.lastCall?.[1].change).toEqual(appearance);
  });
});

describe("a change that comes from elsewhere", () => {
  it("is shown, and what was chosen here of something else stays", async () => {
    const { rerender } = render(<SettingsAppearance onChange={vi.fn()} />);
    const user = userEvent.setup();
    await user.click(radio("Teal"));
    // The button for light and dark at the top of the page, or another tab.
    rerender(
      <SettingsAppearance onChange={vi.fn()} appearance={{ ...appearance, mode: "dark" }} />,
    );
    expect(radio(/^Dark/)).toBeChecked();
    expect(radio("Teal")).toBeChecked();
  });

  it("isn't taken back by the next choice here", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<SettingsAppearance onChange={onChange} />);
    const user = userEvent.setup();
    await user.click(radio(/^Light/));
    rerender(
      <SettingsAppearance onChange={onChange} appearance={{ ...appearance, mode: "dark" }} />,
    );
    await user.click(radio("Teal"));
    expect(onChange).toHaveBeenLastCalledWith(
      { ...appearance, mode: "dark", brand: "teal" },
      { isEverywhere: true, change: { brand: "teal" }, earlier: expect.any(Promise) },
    );
  });

  it("counts for good: an old choice doesn't come back with old values", async () => {
    const { rerender } = render(<SettingsAppearance onChange={vi.fn()} />);
    await userEvent.setup().click(radio(/^Light/));
    rerender(
      <SettingsAppearance onChange={vi.fn()} appearance={{ ...appearance, mode: "dark" }} />,
    );
    rerender(<SettingsAppearance onChange={vi.fn()} appearance={appearance} />);
    expect(radio(/^Like the device/)).toBeChecked();
  });

  it("is only one when it says something else, not when the page draws itself again", async () => {
    const { rerender } = render(<SettingsAppearance onChange={vi.fn()} />);
    await userEvent.setup().click(radio(/^Light/));
    rerender(<SettingsAppearance onChange={vi.fn()} appearance={{ ...appearance }} />);
    expect(radio(/^Light/)).toBeChecked();
  });

  it("reads what the theme of the page is now", () => {
    const chosen = { ...appearance, brand: "teal", text: "large", hasLessMotion: true } as const;
    expect({ ...appearance, ...lookOf(settingsOf(chosen)) }).toEqual(chosen);
    expect(lookOf({})).toEqual(lookOf(settingsOf(appearance)));
  });
});

it("offers a language that was chosen elsewhere, by its name, and survives one that nobody knows", () => {
  const { rerender } = render(
    <SettingsAppearance appearance={{ ...appearance, language: "it-IT" }} />,
  );
  expect(screen.getByRole("combobox", { name: labels.language })).toHaveTextContent(/italiano/i);
  rerender(
    <SettingsAppearance
      appearance={{ ...appearance, language: "en_US", timeZone: "Mars/Olympus" }}
    />,
  );
  // As the browser writes it by itself.
  expect(screen.getByText(/^They look like this: .*2026/)).toBeInTheDocument();
});

it("writes the example as it was chosen", async () => {
  const de = { ...appearance, language: "de-DE", clock: "12" as const, timeZone: "Asia/Tokyo" };
  const { rerender } = render(<SettingsAppearance />);
  expect(screen.getByText(/Thursday, June 18, 2026.*11:30.*\$1,234\.50/)).toBeInTheDocument();
  rerender(<SettingsAppearance appearance={de} />);
  expect(screen.getByText(/Donnerstag, 18\. Juni 2026.*7:30.*1\.234,50/)).toBeInTheDocument();
});
