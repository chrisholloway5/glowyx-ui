import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import { samplePeople } from "./sample-people.js";
import {
  AssigneePicker,
  type AssigneePickerProps,
  DueLabel,
  type DueLabelProps,
  PriorityMark,
  PrioritySelect,
  TaskQuickAdd,
  TaskStateMark,
  TaskStateSelect,
  taskPriorities,
  taskStates,
} from "./task-parts.js";

afterEach(() => vi.useRealTimers());

describe("marks", () => {
  it("draws each state and each priority in a shape of its own, whatever the colours", () => {
    for (const marks of [
      taskStates.map((state) => <TaskStateMark key={state} state={state} />),
      taskPriorities.map((priority) => <PriorityMark key={priority} priority={priority} />),
    ]) {
      const { container, unmount } = render(marks);
      const shapes = [...container.querySelectorAll("svg")].map((svg) =>
        svg.innerHTML.replace(/ class="[^"]*"/g, ""),
      );
      expect(new Set(shapes).size).toBe(marks.length);
      unmount();
    }
  });

  it("is an image with a name, or hidden beside its word", async () => {
    const { container, rerender } = render(<TaskStateMark state="doing" />);
    expect(screen.getByRole("img", { name: "In progress" })).toBeInTheDocument();
    rerender(<PriorityMark priority="high" label="visible" labels={{ high: "Eilig" }} />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("Eilig")).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});

describe("TaskStateSelect and PrioritySelect", () => {
  it("is a button named after the state and the task, and changes the state", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TaskStateSelect defaultValue="doing" taskKey="KIT-42" onValueChange={onValueChange} />);
    const button = screen.getByRole("combobox", { name: "State: in progress, KIT-42" });
    await user.click(button);
    await user.click(await screen.findByRole("option", { name: "Done" }));
    expect(onValueChange).toHaveBeenCalledWith("done", expect.anything());
    expect(button).toHaveAccessibleName("State: done, KIT-42");
  });

  it("stays as its owner says", async () => {
    const user = userEvent.setup();
    render(<PrioritySelect value="low" taskKey="KIT-1" />);
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Urgent" }));
    expect(screen.getByRole("combobox")).toHaveAccessibleName("Priority: low priority, KIT-1");
  });

  it("is submitted as a field, and a reset goes back", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <TaskStateSelect variant="field" name="state" defaultValue="todo" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const field = screen.getByRole("combobox", { name: "State" });
    expect(field).toHaveTextContent("To do");
    await user.click(field);
    await user.click(await screen.findByRole("option", { name: "In review" }));
    expect(new FormData(form).get("state")).toBe("review");
    act(() => form.reset());
    await waitFor(() => expect(new FormData(form).get("state")).toBe("todo"));
  });

  it("names a mark right after a reset", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <form>
        <TaskStateSelect defaultValue="todo" />
      </form>,
    );
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Done" }));
    expect(screen.getByRole("combobox")).toHaveAccessibleName("State: done");
    act(() => (container.querySelector("form") as HTMLFormElement).reset());
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveAccessibleName("State: to do"));
  });
});

describe("AssigneePicker", () => {
  const [ada, tendai, wilhelmina] = samplePeople;
  if (!ada || !tendai || !wilhelmina) throw new Error("There is nobody");
  const left = { ...tendai, leftOn: "2026-05-01" };
  const people = [wilhelmina, left, ada];
  const show = (props: Partial<AssigneePickerProps> = {}) => {
    const onValueChange = vi.fn();
    render(
      <AssigneePicker people={people} meId={ada.id} onValueChange={onValueChange} {...props} />,
    );
    return { onValueChange, user: userEvent.setup() };
  };
  const names = () => screen.getAllByRole("option").map((option) => option.textContent);

  it("lists nobody and me first, and gives the task to several", async () => {
    const { user, onValueChange } = show({ taskKey: "KIT-1" });
    const button = screen.getByRole("combobox", { name: "Assigned to: nobody, KIT-1" });
    await user.click(button);
    expect(await screen.findByRole("dialog", { name: "Assigned to" })).toBeInTheDocument();
    expect(names()).toEqual([
      "Nobody",
      expect.stringMatching(/Ada Berg.*Me/),
      expect.stringContaining(wilhelmina.name),
    ]);
    expect(screen.getByRole("option", { name: "Nobody" })).toHaveAttribute("aria-selected", "true");
    await user.click(screen.getByRole("option", { name: /Ada/ }));
    await user.click(screen.getByRole("option", { name: /Wilhelmina/ }));
    expect(onValueChange.mock.lastCall?.[0]).toEqual([ada.id, wilhelmina.id]);
    await user.click(screen.getByRole("option", { name: "Nobody" }));
    expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
    onValueChange.mockClear();
    await user.click(screen.getByRole("option", { name: "Nobody" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("finds somebody by name, and by 'me'", async () => {
    const { user, onValueChange } = show();
    await user.click(screen.getByRole("combobox"));
    const search = await screen.findByRole("combobox", { name: "Search people" });
    await user.type(search, "wilh");
    expect(names()).toHaveLength(1);
    await user.clear(search);
    await user.type(search, "xyz");
    expect(screen.queryByRole("option")).toBeNull();
    expect(screen.getByText("Nobody has that name.")).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "wilh{Enter}");
    expect(onValueChange.mock.lastCall?.[0]).toEqual([wilhelmina.id]);
  });

  it("lets somebody who left be taken off, and never put on", async () => {
    const { user, onValueChange } = show({ defaultValue: [left.id, ada.id] });
    await user.click(screen.getByRole("combobox"));
    const gone = await screen.findByRole("option", { name: /Tendai.*no longer here/ });
    await user.click(gone);
    expect(onValueChange.mock.lastCall?.[0]).toEqual([ada.id]);
    expect(screen.queryByRole("option", { name: /Tendai/ })).toBeNull();
  });

  it("has words for an account that is gone", async () => {
    const { user, onValueChange } = show({ defaultValue: ["deleted"] });
    const button = screen.getByRole("combobox", { name: "Assigned to: Somebody who left" });
    await user.click(button);
    await user.click(await screen.findByRole("option", { name: /Somebody who left/ }));
    expect(onValueChange.mock.lastCall?.[0]).toEqual([]);
  });

  it("takes one person and closes, without `multiple`", async () => {
    const { user, onValueChange } = show({ multiple: false, defaultValue: [ada.id] });
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: /Wilhelmina/ }));
    expect(onValueChange.mock.lastCall?.[0]).toEqual([wilhelmina.id]);
    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
  });

  it("is found by the label of its Field, and still says who has the task", async () => {
    render(
      <Field>
        <FieldLabel>Owner</FieldLabel>
        <AssigneePicker variant="field" people={people} defaultValue={[ada.id]} />
      </Field>,
    );
    const button = screen.getByRole("combobox", { name: /Owner/ });
    expect(button).toHaveTextContent("Ada Berg");
  });

  it("shows the people while it is read-only, and none of them can be chosen", async () => {
    const { user, onValueChange } = show({ readOnly: true, defaultValue: [ada.id] });
    const button = screen.getByRole("combobox");
    await user.click(button);
    await user.click(await screen.findByRole("option", { name: /Wilhelmina/ }));
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Ada Berg");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("can't be opened while it is disabled", async () => {
    const { user } = show({ disabled: true });
    const button = screen.getByRole("combobox");
    expect(button).toBeDisabled();
    await user.click(button);
    // The list comes a frame after the click, so a look right away would prove nothing.
    await act(() => new Promise((done) => setTimeout(done, 100)));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("DueLabel", () => {
  const now = "2026-06-18T10:30:00Z";
  const text = (props: DueLabelProps) => {
    const { container, unmount } = render(
      <DueLabel now={now} timeZone="UTC" locale="en-GB" {...props} />,
    );
    const found = container.textContent;
    unmount();
    return found;
  };

  it("writes today, tomorrow, a day and how late it is", () => {
    expect(text({ due: "2026-06-18" })).toBe("Today");
    expect(text({ due: "2026-06-19" })).toBe("Tomorrow");
    expect(text({ due: "2026-06-26" })).toBe("Fri 26 Jun");
    expect(text({ due: "2027-01-04" })).toMatch(/4 Jan 2027/);
    expect(text({ due: "2026-06-17" })).toBe("1 day late");
    expect(text({ due: "2026-06-15" })).toBe("3 days late");
    expect(text({ due: null })).toBe("");
  });

  it("says today until the day ends in the reader's zone", () => {
    const due = "2026-06-18";
    // Nearly midnight in New York, where it is the next day in London already.
    const late = "2026-06-19T03:59:00Z";
    expect(text({ due, now: late, timeZone: "America/New_York" })).toBe("Today");
    expect(text({ due, now: late, timeZone: "Europe/London" })).toBe("1 day late");
    expect(text({ due, now: "2026-06-19T04:00:00Z", timeZone: "America/New_York" })).toBe(
      "1 day late",
    );
  });

  it("changes at midnight by itself", () => {
    vi.useFakeTimers({ now: Date.parse("2026-06-18T23:59:30Z") });
    render(<DueLabel due="2026-06-18" timeZone="UTC" locale="en-GB" />);
    expect(screen.getByText("Today")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(31_000));
    expect(screen.getByText("1 day late")).toBeInTheDocument();
  });

  it.each(["done", "dropped"] as const)("is never late when it is %s", (state) => {
    expect(text({ due: "2026-06-15", state })).toBe("Mon 15 Jun");
  });

  it("says nothing of lateness on a server that doesn't know the day", () => {
    expect(renderToStaticMarkup(<DueLabel due="2020-01-01" locale="en-GB" />)).toMatch(/1 Jan/);
  });

  it("shows what isn't a day as it is, in place of taking the list down", () => {
    expect(text({ due: "soon" })).toBe("soon");
  });
});

describe("TaskQuickAdd", () => {
  const paste = (field: HTMLElement, text: string) => {
    const event = createEvent.paste(field, { clipboardData: { getData: () => text } });
    fireEvent(field, event);
    return event.defaultPrevented;
  };

  it("adds with Enter, empties and keeps the focus, and sends no form", async () => {
    const user = userEvent.setup();
    const [onAdd, onSubmit] = [vi.fn(), vi.fn((event) => event.preventDefault())];
    render(
      <form onSubmit={onSubmit}>
        <TaskQuickAdd onAdd={onAdd} />
      </form>,
    );
    const field = screen.getByRole("textbox", { name: "Add a task" });
    await user.type(field, "   {Enter}");
    expect(onAdd).not.toHaveBeenCalled();
    await user.type(field, "Buy the paint {Enter}");
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Buy the paint"]);
    await waitFor(() => expect(field).toHaveValue(""));
    expect(field).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("asks about three pasted lines, then adds three tasks", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<TaskQuickAdd onAdd={onAdd} />);
    const field = screen.getByRole("textbox");
    expect(
      paste(field, "- Buy the paint\n\n2. Wash the brushes\r\n[ ] 1.5 l of white spirit\n"),
    ).toBe(true);
    expect(onAdd).not.toHaveBeenCalled();
    const question = screen.getByRole("group", { name: "Add 3 tasks, one for each line?" });
    const yes = within(question).getByRole("button", { name: "Add 3 tasks" });
    expect(yes).toHaveFocus();
    await expectNoA11yViolations(question);
    await user.click(yes);
    const added = ["Buy the paint", "Wash the brushes", "1.5 l of white spirit"];
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(added);
    await waitFor(() => expect(screen.queryByRole("group")).toBeNull());
    expect(field).toHaveFocus();
  });

  it("adds the lines as one, or takes them back with Escape", async () => {
    const user = userEvent.setup();
    const [onAdd, outside] = [vi.fn(), vi.fn()];
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog that listens for Escape
      <div onKeyDown={outside}>
        <TaskQuickAdd onAdd={onAdd} />
      </div>,
    );
    const field = screen.getByRole("textbox");
    await user.type(field, "Call ");
    outside.mockClear();
    paste(field, "Ada\nBo");
    await user.keyboard("{Escape}");
    expect(outside).not.toHaveBeenCalled();
    expect(field).toHaveValue("Call ");
    expect(field).toHaveFocus();
    paste(field, "Ada\nBo");
    await user.click(screen.getByRole("button", { name: "Add as one" }));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["Call Ada Bo"]);
  });

  it("leaves one pasted line to the browser", () => {
    render(<TaskQuickAdd onAdd={() => {}} />);
    expect(paste(screen.getByRole("textbox"), "Buy the paint\n")).toBe(false);
  });

  it("leaves the focus where the reader has gone while the task was on its way", async () => {
    const user = userEvent.setup();
    let keep = () => {};
    const onAdd = () => new Promise<void>((resolve) => (keep = resolve));
    render(
      <>
        <TaskQuickAdd onAdd={onAdd} />
        <button type="button">Elsewhere</button>
      </>,
    );
    const field = screen.getByRole("textbox");
    await user.type(field, "Buy the paint{Enter}");
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    await user.click(elsewhere);
    await act(async () => keep());
    await waitFor(() => expect(field).toHaveValue(""));
    expect(elsewhere).toHaveFocus();
  });

  it("doesn't take the Enter that ends a Japanese word in Safari for its own", async () => {
    const onAdd = vi.fn();
    render(<TaskQuickAdd onAdd={onAdd} />);
    const field = screen.getByRole("textbox");
    fireEvent.change(field, { target: { value: "塗料" } });
    fireEvent.keyDown(field, { key: "Enter", keyCode: 229 });
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("adds no pasted lines once it is disabled", () => {
    const { rerender } = render(<TaskQuickAdd onAdd={() => {}} />);
    paste(screen.getByRole("textbox"), "Ada\nBo");
    rerender(<TaskQuickAdd onAdd={() => {}} disabled />);
    expect(screen.getByRole("button", { name: "Add 2 tasks" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add as one" })).toBeDisabled();
  });

  it("is described by a hint of the page's and by what went wrong", async () => {
    const user = userEvent.setup();
    render(
      <>
        <TaskQuickAdd aria-describedby="hint" onAdd={() => Promise.reject(new Error("offline"))} />
        <p id="hint">One line for each task.</p>
      </>,
    );
    const field = screen.getByRole("textbox");
    expect(field).toHaveAccessibleDescription("One line for each task.");
    await user.type(field, "Buy the paint{Enter}");
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription(/One line for each task\..*couldn't be added/),
    );
  });

  it("keeps the text when it is refused, and says so", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(null);
    render(<TaskQuickAdd onAdd={onAdd} />);
    const field = screen.getByRole("textbox");
    await user.type(field, "Buy the paint{Enter}");
    expect(await screen.findByText(/couldn't be added/)).toBeInTheDocument();
    expect(field).toHaveValue("Buy the paint");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(field).toHaveValue(""));
    expect(screen.queryByText(/couldn't be added/)).toBeNull();
  });
});
