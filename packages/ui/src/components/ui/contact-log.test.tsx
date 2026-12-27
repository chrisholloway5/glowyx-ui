import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type ContactKind, ContactLog, type ContactLogProps } from "./contact-log.js";

const kinds: ContactKind[] = [
  {
    id: "call",
    label: "Call",
    icon: <svg />,
    outcomes: [
      { id: "reached", label: "Reached" },
      { id: "later", label: "Call back", wantsNext: true },
    ],
  },
  { id: "visit", label: "Visit" },
];
const people = [
  { id: "ana", name: "Ana Ruiz" },
  { id: "ben", name: "Ben Ode" },
];

beforeEach(() => localStorage.clear());

const said = () => screen.queryAllByRole("status").map((node) => node.textContent);
const note = () => screen.getByRole("textbox", { name: "Note" });
const save = () => screen.getByRole("button", { name: "Save" });
const radio = (name: string) => screen.getByRole("radio", { name });
const what = () => screen.getByRole("textbox", { name: "Next step" });
const day = () => screen.getByRole("combobox", { name: "Day" });
const later = () => {
  let yes!: () => void;
  let no!: (error?: unknown) => void;
  const promise = new Promise<void>((resolve, reject) => {
    yes = resolve;
    no = reject;
  });
  return { promise, yes, no };
};
const log = (more: Partial<ContactLogProps> & { ref?: Ref<never> } = {}) => (
  <ContactLog
    kinds={kinds}
    people={people}
    locale="en-US"
    timeZone="Europe/Berlin"
    onSave={() => {}}
    {...more}
  />
);

describe("ContactLog", () => {
  it("is a form with the kind as a radio group and the shortcut on its button", () => {
    render(log());
    expect(screen.getByRole("form", { name: "Log a contact" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Kind" })).toBeInTheDocument();
    expect(radio("Call")).toBeChecked();
    expect(save()).toHaveAccessibleDescription("Ctrl or Cmd+Enter saves.");
    expect(screen.getByRole("combobox", { name: "When" })).toHaveAttribute("placeholder", "Now");
  });

  it("saves once for two presses, with the time of saving, and empties itself", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: new Date("2026-05-10T12:00:00Z") });
    onTestFinished(() => void vi.useRealTimers());
    const answer = later();
    const onSave = vi.fn(() => answer.promise);
    render(log({ onSave }));
    await userEvent.type(note(), "  Asked about flour  ");
    vi.setSystemTime(new Date("2026-05-10T12:30:00Z"));
    await userEvent.click(save());
    await userEvent.click(save());
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0]).toEqual([
      expect.objectContaining({ kind: "call", people: [], note: "Asked about flour" }),
    ]);
    const entry = (onSave.mock.calls[0] as unknown as [{ at: number }])[0];
    expect(entry.at - Date.parse("2026-05-10T12:30:00Z")).toBeLessThan(5000);
    expect(entry.at).toBeGreaterThanOrEqual(Date.parse("2026-05-10T12:30:00Z"));
    expect(Object.keys(entry).sort()).toEqual(["at", "kind", "note", "people"]);
    await act(async () => answer.yes());
    expect(note()).toHaveValue("");
    expect(radio("Call")).toHaveFocus();
  });

  it("says who it was with", async () => {
    const onSave = vi.fn();
    render(log({ onSave, defaultValue: { kind: "call", people: ["ana", "ben"], note: "x" } }));
    await userEvent.click(save());
    await waitFor(() => expect(said()).toContain("Call with Ana Ruiz and Ben Ode saved"));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ people: ["ana", "ben"] }));
  });

  it("says only the kind when nobody was chosen", async () => {
    render(log());
    await userEvent.click(radio("Visit"));
    await userEvent.click(save());
    await waitFor(() => expect(said()).toContain("Visit saved"));
  });

  it("saves with Ctrl+Enter and Cmd+Enter, and makes a line with Enter", async () => {
    const onSave = vi.fn();
    render(log({ onSave }));
    await userEvent.type(note(), "a{Enter}b");
    expect(note()).toHaveValue("a\nb");
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.keyDown(note(), { key: "Enter", ctrlKey: true, repeat: true });
    fireEvent.keyDown(note(), { key: "Enter", ctrlKey: true, isComposing: true });
    fireEvent.keyDown(note(), { key: "Enter", ctrlKey: true, keyCode: 229 });
    fireEvent.keyDown(note(), { key: "a", ctrlKey: true });
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.type(note(), "{Control>}{Enter}{/Control}");
    expect(onSave).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(note()).toHaveValue(""));
    await userEvent.type(note(), "{Meta>}{Enter}{/Meta}");
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it("leaves a key the app has taken", () => {
    const onSave = vi.fn();
    render(log({ onSave, onKeyDown: (event) => event.preventDefault() }));
    fireEvent.keyDown(note(), { key: "Enter", ctrlKey: true });
    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps a typed time, in the zone of the page and over the change of the clocks", async () => {
    const onSave = vi.fn();
    render(log({ onSave }));
    const when = screen.getByRole("combobox", { name: "When" });
    await userEvent.type(when, "2026-10-25 12:00{Enter}");
    await userEvent.click(save());
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ at: Date.parse("2026-10-25T11:00:00Z") }),
    );
  });

  it("sends the outcome and the minutes, and forgets an outcome with its kind", async () => {
    const onSave = vi.fn();
    render(log({ onSave }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Reached" }));
    await userEvent.type(screen.getByRole("spinbutton", { name: "minutes" }), "12");
    await userEvent.click(save());
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ outcome: "reached", minutes: 12 }),
    );
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: "Reached" })).not.toBeChecked(),
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Reached" }));
    await userEvent.click(radio("Visit"));
    expect(screen.queryByRole("checkbox", { name: "Reached" })).toBeNull();
    await userEvent.click(radio("Call"));
    expect(screen.getByRole("checkbox", { name: "Reached" })).not.toBeChecked();
  });

  it("needs a next step with what and a day when the outcome asks for one", async () => {
    const onSave = vi.fn();
    render(log({ onSave }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Call back" }));
    expect(screen.queryByRole("button", { name: "No next step" })).toBeNull();
    await userEvent.click(save());
    expect(onSave).not.toHaveBeenCalled();
    expect(what()).toHaveFocus();
    expect(what()).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.getByText("The next step needs what and a day.", { selector: "p" }),
    ).toBeInTheDocument();
    await userEvent.type(what(), "Ring again");
    await userEvent.click(save());
    expect(onSave).not.toHaveBeenCalled();
    expect(day()).toHaveFocus();
    await userEvent.type(day(), "2026-06-02{Enter}");
    await userEvent.click(save());
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        next: { what: "Ring again", day: "2026-06-02", person: undefined },
      }),
    );
  });

  it("opens a next step on asking, takes it away, and needs both parts once begun", async () => {
    const onSave = vi.fn();
    render(log({ onSave }));
    await userEvent.click(screen.getByRole("button", { name: "Add a next step" }));
    await userEvent.click(screen.getByRole("button", { name: "No next step" }));
    expect(screen.queryByRole("textbox", { name: "Next step" })).toBeNull();
    expect(radio("Call")).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Add a next step" }));
    await userEvent.click(save());
    expect(onSave).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Add a next step" }));
    await userEvent.type(what(), "x");
    await userEvent.click(save());
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("keeps everything after a refusal, and says it once", async () => {
    render(log({ onSave: () => Promise.reject(new Error("Server away.")) }));
    await userEvent.type(note(), "kept");
    await userEvent.click(save());
    expect(await screen.findByText("Server away.", { selector: "p" })).toBeInTheDocument();
    expect(note()).toHaveValue("kept");
    await waitFor(() => expect(said().filter((text) => text === "Server away.")).toHaveLength(1));
    await userEvent.type(note(), "!");
    expect(screen.queryByText("Server away.", { selector: "p" })).toBeNull();
  });

  it("says a refusal without a reason in its own words", async () => {
    render(log({ onSave: () => Promise.reject(), labels: { failed: "Nicht gespeichert." } }));
    await userEvent.click(save());
    expect(await screen.findByText("Nicht gespeichert.", { selector: "p" })).toBeInTheDocument();
  });

  it("doesn't empty what was typed while it was on its way", async () => {
    const answer = later();
    render(log({ onSave: () => answer.promise }));
    await userEvent.type(note(), "first");
    await userEvent.click(save());
    await userEvent.type(note(), " and more");
    await act(async () => answer.yes());
    expect(note()).toHaveValue("first and more");
  });

  it("leaves the focus where somebody has gone meanwhile", async () => {
    const answer = later();
    render(
      <>
        <button type="button">Outside</button>
        {log({ onSave: () => answer.promise })}
      </>,
    );
    await userEvent.click(save());
    screen.getByRole("button", { name: "Outside" }).focus();
    await act(async () => answer.yes());
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus();
  });

  it("doesn't let a late answer touch the next customer's form", async () => {
    const answer = later();
    const view = render(log({ onSave: () => answer.promise, draftKey: "a" }));
    await userEvent.type(note(), "for A");
    await userEvent.click(save());
    view.rerender(log({ onSave: () => answer.promise, draftKey: "b" }));
    expect(note()).toHaveValue("");
    expect(save()).not.toHaveAttribute("aria-busy");
    await userEvent.type(note(), "for B");
    await act(async () => answer.yes());
    expect(note()).toHaveValue("for B");
    await act(() => new Promise((done) => setTimeout(done, 700)));
    expect(said().join("")).not.toContain("saved");
  });

  it("keeps each customer's draft apart and brings it back", async () => {
    const view = render(log({ draftKey: "a" }));
    await userEvent.type(note(), "half done");
    view.rerender(log({ draftKey: "b" }));
    expect(note()).toHaveValue("");
    view.rerender(log({ draftKey: "a" }));
    await waitFor(() => expect(note()).toHaveValue("half done"));
    expect(screen.getByText("What you had written is back.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Discard it" }));
    expect(note()).toHaveValue("");
    expect(radio("Call")).toHaveFocus();
    view.unmount();
    render(log({ draftKey: "a" }));
    expect(note()).toHaveValue("");
    expect(screen.queryByText("What you had written is back.")).toBeNull();
  });

  it("forgets the draft once it is saved", async () => {
    const view = render(log({ draftKey: "c" }));
    await userEvent.type(note(), "done");
    await userEvent.click(save());
    await waitFor(() => expect(note()).toHaveValue(""));
    view.unmount();
    render(log({ draftKey: "c" }));
    expect(note()).toHaveValue("");
  });

  it("tells the app of each change and of a draft that came back", async () => {
    const changed = vi.fn();
    const value = { kind: "call", people: [], note: "" };
    const view = render(log({ value, onValueChange: changed, draftKey: "d" }));
    await userEvent.type(note(), "x");
    expect(changed).toHaveBeenLastCalledWith({ ...value, note: "x" });
    view.rerender(log({ value: { ...value, note: "x" }, onValueChange: changed, draftKey: "d" }));
    view.unmount();
    changed.mockClear();
    render(log({ value, onValueChange: changed, draftKey: "d" }));
    await waitFor(() => expect(changed).toHaveBeenCalledWith({ ...value, note: "x" }));
  });

  it("keeps the focus when the kinds change from outside", () => {
    const view = render(log());
    act(() => radio("Visit").focus());
    fireEvent.click(radio("Visit"));
    view.rerender(log({ kinds: [kinds[0] as ContactKind] }));
    expect(radio("Call")).toHaveFocus();
    expect(radio("Call")).toBeChecked();
  });

  it("is off when it is disabled", async () => {
    const onSave = vi.fn();
    render(log({ onSave, disabled: true }));
    expect(save()).toBeDisabled();
    fireEvent.submit(screen.getByRole("form"));
    fireEvent.keyDown(screen.getByRole("form"), { key: "Enter", ctrlKey: true });
    expect(onSave).not.toHaveBeenCalled();
  });

  it("searches the offered people when the app searches none", async () => {
    render(log());
    await userEvent.click(screen.getByRole("combobox", { name: "With" }));
    await userEvent.keyboard("ben");
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(1));
    expect(screen.getByRole("option")).toHaveTextContent("Ben Ode");
  });

  it("sends and names who was chosen", async () => {
    const onSave = vi.fn();
    render(log({ onSave }));
    await userEvent.click(screen.getByRole("combobox", { name: "With" }));
    await userEvent.keyboard("ben");
    await userEvent.click(await screen.findByRole("option", { name: /Ben Ode/ }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(save());
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ people: ["ben"] });
    await waitFor(() => expect(said()).toContain("Call with Ben Ode saved"));
  });

  it("shows a next step that is already there, and forgets what was open for the next one", () => {
    const view = render(
      log({ draftKey: "a", defaultValue: { kind: "visit", people: [], note: "" } }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Add a next step" }));
    fireEvent.change(what(), { target: { value: "Ring" } });
    fireEvent.click(save());
    expect(screen.getByText("The next step needs what and a day.")).toBeInTheDocument();
    view.rerender(log({ draftKey: "b" }));
    expect(screen.queryByText("The next step needs what and a day.")).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Next step" })).toBeNull();
    view.rerender(
      log({ value: { kind: "visit", people: [], note: "", next: { what: "Ring", day: "" } } }),
    );
    expect(what()).toHaveValue("Ring");
  });

  it("keeps the app's handlers, class, name and ref", () => {
    const onFocus = vi.fn();
    const ref = createRef<never>();
    const { container } = render(
      log({ onFocus, ref, className: "opacity-50", "aria-label": "Mine" }),
    );
    fireEvent.focus(note());
    expect(onFocus).toHaveBeenCalled();
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(container.firstElementChild).toHaveAttribute("aria-label", "Mine");
  });

  it("renders on a server", () => {
    expect(renderToString(log())).toContain("Log a contact");
  });

  it("has no axe violations", async () => {
    render(log());
    await userEvent.click(screen.getByRole("checkbox", { name: "Call back" }));
    await expectNoA11yViolations(document.body);
    expect(within(screen.getByRole("form")).getByRole("group", { name: "Kind" })).toBeVisible();
  });
});
