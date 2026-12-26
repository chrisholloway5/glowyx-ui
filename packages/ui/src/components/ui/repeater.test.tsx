import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "./button.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import { Repeater, RepeaterAdd, RepeaterItem, type RepeaterProps } from "./repeater.js";

interface Guest {
  name: string;
  email: string;
}

const guest = (name = ""): Guest => ({ name, email: name && `${name.toLowerCase()}@example.com` });
const three = ["Ada", "Bo", "Cleo"].map(guest);

type GuestsProps = Partial<Omit<RepeaterProps<Guest>, "children">> & { required?: boolean };

/** Uncontrolled inputs: what people type is only in the page. */
function Guests({ required = false, ...props }: GuestsProps) {
  return (
    <Repeater
      name="guests"
      itemLabel="Guest"
      addLabel="Add a guest"
      createItem={guest}
      defaultValue={props.value ? undefined : three}
      {...props}
    >
      {(item, { name }) => (
        <RepeaterItem>
          <Field name={name("name")}>
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue={item.name} required={required} />
            <FieldError />
          </Field>
          <Field name={name("email")}>
            <FieldLabel>Email</FieldLabel>
            <Input defaultValue={item.email} />
            <FieldError />
          </Field>
        </RepeaterItem>
      )}
    </Repeater>
  );
}

/** Keeps the guests itself, and changes them from outside too. */
function Owned() {
  const [guests, setGuests] = useState(three);
  return (
    <>
      <Guests value={guests} onValueChange={setGuests} />
      <Button onClick={() => setGuests([...guests].reverse())}>Turn round</Button>
    </>
  );
}

/** As a store that gives out copies, never the same object twice. */
function Copied() {
  const [guests, setGuests] = useState(three);
  return (
    <Guests
      value={guests.map((item) => ({ ...item }))}
      onValueChange={setGuests}
      getKey={({ email }) => email}
    />
  );
}

/** Sends the guests to a server that knows no Bo. */
function Party({ onSend, ...props }: GuestsProps & { onSend: (values: object) => void }) {
  const [errors, setErrors] = useState({});
  return (
    <Form
      errors={errors}
      onFormSubmit={(values) => {
        onSend(values);
        const wrong = Object.entries(values).find(([, value]) => value === "Bo");
        setErrors(wrong ? { [wrong[0]]: "We know no Bo." } : {});
      }}
    >
      <Guests {...props} />
      <Button type="submit">Send</Button>
    </Form>
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const names = () => screen.queryAllByRole<HTMLInputElement>("textbox", { name: "Name" });
const texts = () => names().map(({ value }) => value);
const sent = () => names().map(({ name }) => name);
const groups = () =>
  screen
    .queryAllByRole("group")
    .map(
      (group) =>
        group.getAttribute("aria-labelledby") && within(group).getByText(/^Guest \d$/).textContent,
    );
/** What a screen reader is told next. */
const spoken = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((el) => el.textContent)).toContain(text));

afterEach(() => vi.useRealTimers());

describe("Repeater", () => {
  it("draws every item with its number, its fields and their names", () => {
    render(<Guests />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(groups()).toEqual(["Guest 1", "Guest 2", "Guest 3"]);
    expect(texts()).toEqual(["Ada", "Bo", "Cleo"]);
    expect(sent()).toEqual(["guests[0].name", "guests[1].name", "guests[2].name"]);
    expect(button("Remove Guest 2")).toBeVisible();
    expect(button("Add a guest")).toBeVisible();
  });

  it("keeps the text and the focus of the third when the second goes", async () => {
    const user = userEvent.setup();
    let removeSecond = () => {};
    render(
      <Repeater createItem={guest} defaultValue={three} name="guests">
        {(item, { name, index, remove }) => {
          if (index === 1) removeSecond = remove;
          return (
            <RepeaterItem>
              <Input aria-label="Name" name={name("name")} defaultValue={item.name} />
            </RepeaterItem>
          );
        }}
      </Repeater>,
    );
    const third = names()[2] as HTMLInputElement;
    await user.type(third, "patra");
    act(() => removeSecond());
    expect(texts()).toEqual(["Ada", "Cleopatra"]);
    expect(names()[1]).toBe(third);
    expect(third).toHaveFocus();
    expect(sent()).toEqual(["guests[0].name", "guests[1].name"]);
  });

  it("adds an empty item and puts the focus in its first field", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Guests onValueChange={onValueChange} />);
    await user.click(button("Add a guest"));
    expect(names()).toHaveLength(4);
    expect(names()[3]).toHaveFocus();
    expect(names()[3]).toHaveAttribute("name", "guests[3].name");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith([...three, guest()], {
      reason: "add",
      index: 3,
    });
    await spoken("Guest 4 added");
  });

  it("moves the focus to the next item's button after removing, then the one before, then Add", async () => {
    const user = userEvent.setup();
    render(<Guests undoTime={0} />);
    await user.click(button("Remove Guest 2"));
    // It was the third.
    expect(texts()).toEqual(["Ada", "Cleo"]);
    expect(button("Remove Guest 2")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(button("Remove Guest 1")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(button("Add a guest")).toHaveFocus();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("says what was removed, and brings it back with its text at its place", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Guests onValueChange={onValueChange} />);
    const second = names()[1] as HTMLInputElement;
    await user.type(second, "nnie");
    await user.click(button("Remove Guest 2"));
    expect(onValueChange).toHaveBeenLastCalledWith([three[0], three[2]], {
      reason: "remove",
      index: 1,
    });
    expect(texts()).toEqual(["Ada", "Cleo"]);
    expect(second).toBeDisabled();
    expect(second.name).toBe("");
    expect(screen.getAllByText("Guest 2 removed")[0]).toBeVisible();
    await spoken("Guest 2 removed");

    await user.click(button("Undo"));
    expect(onValueChange).toHaveBeenLastCalledWith(three, { reason: "undo", index: 1 });
    expect(texts()).toEqual(["Ada", "Bonnie", "Cleo"]);
    expect(names()[1]).toBe(second);
    expect(second).toBeEnabled();
    expect(second).toHaveFocus();
    expect(sent()).toEqual(["guests[0].name", "guests[1].name", "guests[2].name"]);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    await spoken("Guest 2 is back");
  });

  it("forgets a removed item after a while, but not under the pointer or the focus", () => {
    vi.useFakeTimers();
    render(<Guests undoTime={1000} />);
    fireEvent.click(button("Remove Guest 1"));
    const undo = button("Undo");
    act(() => vi.advanceTimersByTime(900));
    fireEvent.pointerEnter(undo);
    act(() => vi.advanceTimersByTime(5000));
    act(() => undo.focus());
    fireEvent.pointerLeave(undo);
    act(() => vi.advanceTimersByTime(5000));
    expect(undo).toBeVisible();
    act(() => undo.blur());
    act(() => vi.advanceTimersByTime(900));
    expect(undo).toBeVisible();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(document.querySelectorAll("input")).toHaveLength(4);
  });

  it("keeps to its minimum and says why, and an uncontrolled one starts with as many", async () => {
    const user = userEvent.setup();
    render(<Guests defaultValue={[]} min={2} />);
    expect(names()).toHaveLength(2);
    const remove = button("Remove Guest 1");
    expect(remove).toHaveAttribute("aria-disabled", "true");
    expect(remove).toHaveAccessibleDescription("At least 2");
    await user.click(remove);
    expect(names()).toHaveLength(2);
    await user.click(button("Add a guest"));
    await user.click(button("Remove Guest 1"));
    expect(names()).toHaveLength(2);
  });

  it("keeps to its maximum and says why, also for an item that would come back", async () => {
    const user = userEvent.setup();
    render(<Guests max={3} />);
    const add = button("Add a guest 3 at most");
    expect(add).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Remove Guest 3"));
    await user.click(button("Add a guest"));
    expect(texts()).toEqual(["Ada", "Bo", ""]);
    expect(button("Undo")).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Undo"));
    expect(texts()).toEqual(["Ada", "Bo", ""]);
  });

  it("moves an item with two buttons, which keep the focus, and says where it went", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Guests order="buttons" onValueChange={onValueChange} />);
    await user.type(names()[2] as HTMLInputElement, "patra");
    await user.click(button("Move Guest 3 up"));
    expect(texts()).toEqual(["Ada", "Cleopatra", "Bo"]);
    expect(sent()).toEqual(["guests[0].name", "guests[1].name", "guests[2].name"]);
    expect(onValueChange).toHaveBeenLastCalledWith([three[0], three[2], three[1]], {
      reason: "move",
      index: 1,
      from: 2,
    });
    // It is the second now.
    expect(button("Move Guest 2 up")).toHaveFocus();
    await spoken("Guest 3, moved to position 2 of 3");
    await user.keyboard("{Enter}");
    expect(button("Move Guest 1 up")).toHaveFocus();
    expect(button("Move Guest 1 up")).toHaveAttribute("aria-disabled", "true");
    expect(texts()).toEqual(["Cleopatra", "Ada", "Bo"]);
  });

  it("moves an item with its handle, by the menu or Alt with an arrow key", async () => {
    const user = userEvent.setup();
    render(<Guests order="handle" />);
    act(() => button("Move Guest 1").focus());
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(texts()).toEqual(["Bo", "Ada", "Cleo"]);
    expect(button("Move Guest 2")).toHaveFocus();
    await user.click(button("Move Guest 2"));
    await user.click(await screen.findByRole("menuitem", { name: "Move down" }));
    expect(texts()).toEqual(["Bo", "Cleo", "Ada"]);
    await waitFor(() => expect(button("Move Guest 3")).toHaveFocus());
  });

  it("does nothing while it is disabled", async () => {
    render(<Guests disabled order="buttons" />);
    for (const element of [...screen.getAllByRole("button"), ...screen.getAllByRole("textbox")]) {
      expect(element).toBeDisabled();
    }
  });

  it("starts again when its form is reset", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Guests />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.type(names()[0] as HTMLInputElement, "m");
    await user.click(button("Remove Guest 2"));
    await user.click(button("Add a guest"));
    await user.click(button("Reset"));
    await waitFor(() => expect(texts()).toEqual(["Ada", "Bo", "Cleo"]));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(sent()).toEqual(["guests[0].name", "guests[1].name", "guests[2].name"]);
  });

  it("draws everything on the server", () => {
    const html = renderToString(<Guests order="handle" layout="row" columns={[2, 1]} />);
    expect(html).toContain('name="guests[2].name"');
    expect(html).toContain("Guest 3");
  });

  it("names its fields in another way, and those of a list inside an item", () => {
    render(
      <Repeater
        name="guests"
        createItem={guest}
        defaultValue={three}
        nameFormat={(list, number, field) => `${list}[${number}][${field}]`}
      >
        {(_, { name }) => (
          <RepeaterItem>
            <Repeater name={name("pets")} createItem={guest} defaultValue={["Rex"].map(guest)}>
              {(pet, tools) => (
                <RepeaterItem title={null}>
                  <Input aria-label="Name" name={tools.name()} defaultValue={pet.name} />
                </RepeaterItem>
              )}
            </Repeater>
          </RepeaterItem>
        )}
      </Repeater>,
    );
    expect(sent()).toEqual(["guests[0][pets][0]", "guests[1][pets][0]", "guests[2][pets][0]"]);
    expect(screen.getAllByRole("group", { name: "Item 1" })).toHaveLength(4);
  });

  it("lets an owner decide, and draws what he says", async () => {
    const user = userEvent.setup();
    render(<Owned />);
    await user.click(button("Add a guest"));
    expect(names()).toHaveLength(4);
    expect(names()[3]).toHaveFocus();
    await user.click(button("Remove Guest 1"));
    expect(texts()).toEqual(["Bo", "Cleo", ""]);
    expect(button("Remove Guest 1")).toHaveFocus();
    await user.click(button("Undo"));
    expect(texts()).toEqual(["Ada", "Bo", "Cleo", ""]);
    // Changed from outside: every item is known, and keeps what was typed.
    const [first] = names();
    await user.type(names()[2] as HTMLInputElement, "patra");
    await user.click(button("Turn round"));
    expect(texts()).toEqual(["", "Cleopatra", "Bo", "Ada"]);
    expect(names()[3]).toBe(first);
    expect(sent()).toEqual([0, 1, 2, 3].map((i) => `guests[${i}].name`));
  });

  it("changes nothing for an owner who wants nothing changed", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Guests value={three} onValueChange={onValueChange} order="buttons" />);
    await user.click(button("Remove Guest 1"));
    await user.click(button("Add a guest"));
    await user.click(button("Move Guest 1 down"));
    expect(texts()).toEqual(["Ada", "Bo", "Cleo"]);
    // Each is asked for from what there is, not from what was refused.
    expect(onValueChange.mock.calls.map(([value]) => value.length)).toEqual([2, 4, 3]);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("knows copies of its items by their key", async () => {
    const user = userEvent.setup();
    render(<Copied />);
    await user.type(names()[1] as HTMLInputElement, "nnie");
    await user.click(button("Remove Guest 1"));
    expect(texts()).toEqual(["Bonnie", "Cleo"]);
    await user.click(button("Undo"));
    expect(texts()).toEqual(["Ada", "Bonnie", "Cleo"]);
  });

  it("makes several changes in one event, one after the other", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Repeater createItem={guest} defaultValue={three} onValueChange={onValueChange}>
        {(item, { index, update, insert, remove }) => (
          <RepeaterItem
            title={item.name}
            actions={
              <Button
                onClick={() => {
                  update({ email: "" });
                  insert({ ...item, name: `${item.name} 2` });
                  update((last) => ({ ...last, name: `${last.name} 1` }));
                }}
              >
                Double {index}
              </Button>
            }
          >
            <Button onClick={remove}>Drop {index}</Button>
          </RepeaterItem>
        )}
      </Repeater>,
    );
    await user.click(button("Double 0"));
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
    expect(onValueChange).toHaveBeenLastCalledWith(
      [{ name: "Ada 1", email: "" }, { ...three[0], name: "Ada 2" }, three[1], three[2]],
      { reason: "update", index: 0 },
    );
    expect(button("Drop 1")).toHaveFocus();
    await user.click(button("Drop 1"));
    expect(button("Remove Item 2")).toHaveFocus();
  });

  it("takes a new text for an item that is a text", async () => {
    const user = userEvent.setup();
    render(
      <Repeater createItem={() => ""} defaultValue={["a", "b"]}>
        {(tag, { update }) => (
          <RepeaterItem>
            <Input aria-label="Name" value={tag} onValueChange={update} />
          </RepeaterItem>
        )}
      </Repeater>,
    );
    await user.type(names()[1] as HTMLInputElement, "cd");
    expect(texts()).toEqual(["a", "bcd"]);
  });

  it("adds another kind with a button of its own in the footer", async () => {
    const user = userEvent.setup();
    render(
      <Guests
        defaultValue={[]}
        empty="No guests yet"
        footer={
          <>
            <RepeaterAdd />
            <RepeaterAdd createItem={() => guest("Host")}>Add a host</RepeaterAdd>
          </>
        }
      />,
    );
    expect(screen.getByText("No guests yet")).toBeVisible();
    await user.click(button("Add a host"));
    await user.click(button("Add a guest"));
    expect(texts()).toEqual(["Host", ""]);
    expect(screen.queryByText("No guests yet")).toBeNull();
  });

  it("shows a server's error at its item, also when another goes, and sends names without gaps", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<Party onSend={onSend} />);
    await user.click(button("Send"));
    await waitFor(() => expect(names()[1]).toBeInvalid());
    expect(names()[1]).toHaveAccessibleDescription("We know no Bo.");
    // The error waits for the name "guests[1].name", so nobody else may get it.
    await user.click(button("Remove Guest 1"));
    expect(texts()).toEqual(["Bo", "Cleo"]);
    expect(names()[0]).toBeInvalid();
    expect(names()[1]).toBeValid();
    await user.click(button("Remove Guest 1"));
    await user.click(button("Add a guest"));
    expect(texts()).toEqual(["Cleo", ""]);
    for (const name of names()) expect(name).toBeValid();

    await user.keyboard("Dan");
    await user.click(button("Send"));
    expect(onSend.mock.calls.at(-1)?.[0]).toEqual({
      "guests[0].name": "Cleo",
      "guests[0].email": "cleo@example.com",
      "guests[1].name": "Dan",
      "guests[1].email": "",
    });
    expect(sent()).toEqual(["guests[0].name", "guests[1].name"]);
  });

  it("is not held up by an error in an item that was removed", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<Party onSend={onSend} required />);
    await user.click(button("Add a guest"));
    await user.click(button("Send"));
    expect(names()[3]).toBeInvalid();
    expect(onSend).not.toHaveBeenCalled();
    await user.click(button("Remove Guest 4"));
    await user.click(button("Send"));
    expect(onSend).toHaveBeenCalledOnce();
    // What was sent is settled: the item can't come back any more.
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("sends a plain form without gaps too", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSend([...new FormData(event.currentTarget).keys()]);
        }}
      >
        <Repeater name="tags" createItem={() => ""} defaultValue={["a", "b", "c"]}>
          {(tag, { name }) => (
            <RepeaterItem>
              <Input
                aria-label="Name"
                name={name()}
                defaultValue={tag}
                aria-invalid={tag === "b"}
              />
            </RepeaterItem>
          )}
        </Repeater>
        <button type="submit">Send</button>
      </form>,
    );
    // While something is wrong, everybody keeps the name that an error may wait for.
    await user.click(button("Remove Item 1"));
    expect(sent()).toEqual(["tags[1]", "tags[2]"]);
    await user.click(button("Send"));
    expect(onSend).toHaveBeenLastCalledWith(["tags[1]", "tags[2]"]);
    await user.click(button("Remove Item 1"));
    expect(sent()).toEqual(["tags[2]"]);
    await user.click(button("Send"));
    expect(onSend).toHaveBeenLastCalledWith(["tags[0]"]);
  });

  it("works in Strict Mode, and says where a part of it is missing", async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Guests />
      </StrictMode>,
    );
    await user.click(button("Add a guest"));
    await user.click(button("Remove Guest 1"));
    await user.click(button("Undo"));
    expect(texts()).toEqual(["Ada", "Bo", "Cleo", ""]);
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<RepeaterItem />)).toThrow("RepeaterItem must be inside Repeater.");
    expect(() => render(<RepeaterAdd />)).toThrow("RepeaterAdd must be inside Repeater.");
  });
});
