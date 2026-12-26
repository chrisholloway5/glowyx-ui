// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsPage } from "./settings-page";
import * as data from "./settings-page-data";
import { alike, differing } from "./settings-page-draft";
import { problemOf, written } from "./settings-page-field";

afterEach(cleanup);

const options = data.sections.flatMap(({ settings }) =>
  settings.flatMap((one) => ("options" in one && one.kind === "select" ? one.options : [])),
);
const settings = data.sections.flatMap((section) => section.settings);
const settingOf = (name: string) => settings.find((one) => one.name === name) as data.Setting;

testSectionContract(SettingsPage, {
  // The page around it has the main landmark. Its sections and its links are landmarks of their own.
  landmark: "none",
  level: 1,
  looks: [
    { status: "loading" },
    { status: "error", onRetry: () => {} },
    { locked: "Only Sana can change these settings." },
  ],
  optional: { description: null, changedBy: null, danger: null },
  data,
  // They are the addresses of the sections, as "/settings#hours".
  addresses: data.sections.map(({ id }) => id),
  later: [
    // In what somebody typed, what is wrong with it, a closed select and a question.
    ...Object.values(data.values).flat().map(String),
    ...settings.flatMap((one) => ("required" in one && one.required ? [one.required] : [])),
    ...settings.flatMap((one) => ("wrong" in one && one.wrong ? [one.wrong] : [])),
    ...settings.flatMap((one) => ("pattern" in one && one.pattern ? [one.pattern] : [])),
    ...options.map(({ label }) => label),
    // A dot, and no word.
    ...settings.flatMap((one) =>
      "options" in one ? one.options.flatMap(({ color }) => color ?? []) : [],
    ),
    ...(data.danger ? [data.danger.question, data.danger.loss] : []),
  ],
});

describe("SettingsPage", () => {
  const box = (name: string) => screen.getByRole("textbox", { name }) as HTMLInputElement;
  const type = (name: string, value: string) =>
    act(async () => void fireEvent.change(box(name), { target: { value } }));
  const press = (name: string | RegExp, role = "button") =>
    act(async () => void fireEvent.click(screen.getByRole(role, { name })));
  const bar = () => document.querySelector("[data-slot=save-bar]") as HTMLElement | null;

  it("waits with every setting for Save, and sends only what was changed", async () => {
    const onSave = vi.fn(async () => {});
    render(<SettingsPage onSave={onSave} />);
    await press("Remind the guests", "switch");
    await type("Name", "Studio Nord");
    expect(onSave).not.toHaveBeenCalled();
    expect(
      within(bar() as HTMLElement).getByText("2 changes in Your page and Notices"),
    ).toBeTruthy();
    await press("Save");
    await waitFor(() =>
      expect(onSave).toHaveBeenCalledExactlyOnceWith({ name: "Studio Nord", remind: true }),
    );
    await waitFor(() => expect(screen.queryByText("1 change")).toBeNull());
  });

  it("marks the section of a change, there and in the links, until it is as it was", async () => {
    render(<SettingsPage />);
    await type("Name", "Studio Nord");
    const page = screen.getByRole("region", { name: "Your page" });
    expect(within(page).getByText("1 change")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Your page (changed)" })).toBeTruthy();
    await type("Name", "Studio Lindqvist");
    expect(within(page).queryByText("1 change")).toBeNull();
  });

  it("counts the sections in the bar when they are more than two", async () => {
    render(<SettingsPage />);
    await type("Name", "Studio Nord");
    await press("Mon");
    await press("Remind the guests", "switch");
    expect(within(bar() as HTMLElement).getByText("3 changes in 3 sections")).toBeTruthy();
  });

  it("says what is wrong in its own words, and saves nothing", async () => {
    const onSave = vi.fn();
    render(<SettingsPage onSave={onSave} />);
    await type("Address of the page", "Not Good");
    await type("Email", "studio@");
    await press("Save");
    await screen.findByText("Use small letters, digits and hyphens.");
    expect(screen.getByText("Enter an address such as name@example.com.")).toBeTruthy();
    await screen.findByText("2 fields need a look");
    expect(onSave).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(box("Address of the page")));
  });

  it("says at the setting what the server found, and keeps what was typed", async () => {
    const onSave = vi.fn().mockRejectedValue({ fields: { address: "This address is taken." } });
    render(<SettingsPage onSave={onSave} />);
    await type("Address of the page", "nord");
    await press("Save");
    expect(await screen.findByText("This address is taken.")).toBeTruthy();
    expect(await screen.findByText("1 field needs a look")).toBeTruthy();
    expect(box("Address of the page").value).toBe("nord");
  });

  it("says why nothing was saved, and saves the same at the next try", async () => {
    const onSave = vi
      .fn()
      .mockRejectedValueOnce(new Error("The server didn't answer."))
      .mockResolvedValue(undefined);
    render(<SettingsPage onSave={onSave} />);
    await type("Name", "Studio Nord");
    await press("Save");
    expect((await screen.findAllByText("The server didn't answer.")).length).toBeGreaterThan(0);
    await press("Save");
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    expect(onSave).toHaveBeenLastCalledWith({ name: "Studio Nord" });
  });

  it("takes in what somebody else has saved, and keeps what was typed", async () => {
    const { rerender } = render(<SettingsPage values={data.values} onSave={() => {}} />);
    await type("Name", "Studio Nord");
    rerender(
      <SettingsPage
        values={{ ...data.values, name: "Studio Jun", email: "jun@example.com" }}
        changedBy={{ name: "Jun", when: "just now" }}
        onSave={() => {}}
      />,
    );
    expect(box("Email").value).toBe("jun@example.com");
    expect(box("Name").value).toBe("Studio Nord");
    expect(screen.getByText(/^Jun has saved this meanwhile: Name and Email\./)).toBeTruthy();
    expect(screen.getByText(/Jun has saved “Studio Jun” here/)).toBeTruthy();
    // Only the name is a change of this person's.
    expect(within(bar() as HTMLElement).getByText("1 change in Your page")).toBeTruthy();
    await press("Take theirs");
    expect(box("Name").value).toBe("Studio Jun");
  });

  it("makes no news of one's own save when it comes back", async () => {
    const onSave = vi.fn(async () => {});
    const { rerender } = render(<SettingsPage values={data.values} onSave={onSave} />);
    await type("Name", "Studio Nord");
    await press("Save");
    await waitFor(() => expect(screen.queryByText("1 change")).toBeNull());
    rerender(<SettingsPage values={{ ...data.values, name: "Studio Nord" }} onSave={onSave} />);
    expect(screen.queryByText(/has saved this meanwhile/)).toBeNull();
    expect(box("Name").value).toBe("Studio Nord");
  });

  it("goes back to what is saved with Discard", async () => {
    render(<SettingsPage />);
    await type("Name", "Studio Nord");
    await press("Discard");
    expect(box("Name").value).toBe("Studio Lindqvist");
  });

  it("changes nothing for somebody who may not, and says why", () => {
    render(<SettingsPage locked="Only Sana can change these settings." />);
    expect(screen.getByText("Only Sana can change these settings.")).toBeTruthy();
    expect(box("Name").disabled).toBe(true);
    expect(screen.getByRole("switch", { name: "A new booking" })).toHaveProperty("ariaDisabled");
    expect(bar()).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete the page" })).toBeNull();
  });

  it("deletes only after the word was typed, and says when that failed", async () => {
    const onDelete = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(undefined);
    render(<SettingsPage onDelete={onDelete} />);
    await press("Delete the page");
    const question = within(await screen.findByRole("alertdialog"));
    const go = question.getByRole("button", { name: "Delete the page" });
    await act(async () => void fireEvent.click(go));
    expect(onDelete).not.toHaveBeenCalled();
    const word = question.getByRole("textbox", { name: "Type lindqvist to go on" });
    await act(async () => void fireEvent.change(word, { target: { value: "lindqvist" } }));
    await act(async () => void fireEvent.click(go));
    expect(onDelete).toHaveBeenCalledOnce();
    expect(question.getByText("That didn't work, and nothing was deleted.")).toBeTruthy();
    await act(async () => void fireEvent.click(go));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("compares lists without their order, and nothing with nothing", () => {
    expect(alike(["a", "b"], ["b", "a"])).toBe(true);
    expect(alike(["a"], ["a", "b"])).toBe(false);
    expect(alike(null, undefined)).toBe(true);
    expect(alike("", null)).toBe(false);
    expect(differing(["x", "y"], { x: 1, y: 2 }, { x: 1, y: 3 })).toEqual(["y"]);
  });

  it("finds what is wrong with an address, and writes values in words", () => {
    expect(problemOf(settingOf("address"), "nord-2")).toBeNull();
    expect(problemOf(settingOf("address"), "nord-")).toBe("Use small letters, digits and hyphens.");
    expect(problemOf(settingOf("name"), "  ")).toBe(
      "Enter a name. It stands at the top of your page.",
    );
    expect(problemOf(settingOf("welcome"), "")).toBeNull();
    const words = (name: string, value: data.Value) =>
      written(settingOf(name), value, data.labels, "en-US");
    expect(words("days", ["mon", "sun"])).toBe("Mon and Sun");
    expect(words("days", [])).toBe("nothing");
    expect(words("opens", "17:30")).toMatch(/^5:30\sPM$/);
    expect(words("remind", false)).toBe("Off");
    expect(words("pause", 20)).toBe("20 minutes");
    expect(words("notice", "24")).toBe("The day before");
  });
});
