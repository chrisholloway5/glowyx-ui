import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerIntersection } from "../../../test/observers.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { AsyncCombobox, type AsyncComboboxDetails } from "./async-combobox.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Field, FieldLabel } from "./field.js";

interface Person {
  id: string;
  name: string;
}

const person = (id: string, name: string): Person => ({ id, name });
const ada = person("p1", "Ada Berg");
const adil = person("p2", "Adil Kaya");
const bea = person("p3", "Bea Lind");
const nameOf = ({ name }: Person) => name;
const idOf = ({ id }: Person) => id;
const byId = { itemToStringLabel: nameOf, itemToStringValue: idOf };

/** Forty numbered people, ten to a page. */
const many = Array.from({ length: 40 }, (_, index) => person(`n${index + 1}`, `No ${index + 1}`));
async function loadMany({ query, cursor }: AsyncOptionsRequest) {
  const found = many.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase()));
  const start = Number(cursor ?? 0);
  return {
    items: found.slice(start, start + 10),
    cursor: start + 10 < found.length ? String(start + 10) : null,
  };
}

interface Asked extends AsyncOptionsRequest {
  answer: (items: Person[], cursor?: string) => Promise<void>;
  fail: () => Promise<void>;
}

/** A server whose answers the test gives by hand, in the order it likes. */
function byHand() {
  const asked: Asked[] = [];
  const load = vi.fn(
    (request: AsyncOptionsRequest) =>
      new Promise<AsyncOptionsPage<Person>>((resolve, reject) => {
        asked.push({
          ...request,
          answer: (items, cursor) => act(async () => resolve({ items, cursor })),
          fail: () => act(async () => reject(new Error("offline"))),
        });
      }),
  );
  return { load, asked };
}

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Person" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const list = () => screen.getByRole("listbox");
/** What a screen reader hears of the list. */
const said = () => {
  const region = document.querySelector("[data-slot=async-combobox-status]");
  const copy = region?.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true]")) hidden.remove();
  // Base UI ends the first text with a character that nobody sees, so that it is read at all.
  return copy.textContent?.replace("\u2060", "");
};
/** Types without a click before it, which would open the list and load its first page. */
const typeInto = async (text: string) => {
  await userEvent.tab();
  await userEvent.keyboard(text);
};
const dataOf = (form: HTMLElement) => [...new FormData(form as HTMLFormElement)];

afterEach(() => void vi.restoreAllMocks());

function Two() {
  const [value, setValue] = useState<string | null>("p1");
  return (
    <>
      <AsyncCombobox<Person>
        {...byId}
        aria-label="Person"
        load={async () => ({ items: [ada, adil, bea] })}
        value={value}
        onValueChange={(next, details) => {
          if (next === "p2") details.cancel();
          else setValue(next);
        }}
      />
      <button type="button" onClick={() => setValue("p3")}>
        Bea
      </button>
    </>
  );
}

describe("AsyncCombobox", () => {
  it("loads nothing before it opens, then a first page, and gives the value and the item", async () => {
    const { load, asked } = byHand();
    const onValueChange = vi.fn();
    render(
      <form aria-label="Task">
        <Field>
          <FieldLabel>Person</FieldLabel>
          <AsyncCombobox<Person>
            {...byId}
            load={load}
            name="person"
            placeholder="e.g. Ada"
            onValueChange={onValueChange}
          />
        </Field>
      </form>,
    );
    expect(load).not.toHaveBeenCalled();
    expect(input()).toHaveAttribute("placeholder", "e.g. Ada");
    await userEvent.click(input());
    expect(load).toHaveBeenCalledTimes(1);
    expect(asked[0]).toMatchObject({ query: "", cursor: undefined });
    expect(document.querySelectorAll("[data-slot=async-combobox-waiting-row]")).toHaveLength(3);
    expect(list()).toHaveAttribute("aria-busy", "true");
    await asked[0]?.answer([ada, adil]);
    expect(options()).toEqual(["Ada Berg", "Adil Kaya"]);
    expect(document.querySelector("[data-slot=async-combobox-waiting]")).toBeNull();
    expect(list()).not.toHaveAttribute("aria-busy");
    await userEvent.click(screen.getByRole("option", { name: "Adil Kaya" }));
    expect(input()).toHaveValue("Adil Kaya");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const [value, details] = onValueChange.mock.calls[0] as [string, AsyncComboboxDetails<Person>];
    expect(value).toBe("p2");
    expect(details.items).toEqual([adil]);
    expect(details.reason).toBe("item-press");
    expect(dataOf(screen.getByRole("form"))).toEqual([["person", "p2"]]);
    // The text that the choice has written is no search.
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("takes texts, and options with a value and a label, as they are", async () => {
    const { rerender } = render(
      <AsyncCombobox aria-label="Person" load={async () => ({ items: ["Bergen", "Bern"] })} />,
    );
    await userEvent.click(input());
    await userEvent.click(await screen.findByRole("option", { name: "Bern" }));
    expect(input()).toHaveValue("Bern");
    const onValueChange = vi.fn();
    rerender(
      <AsyncCombobox
        key="objects"
        aria-label="Person"
        load={async () => ({
          items: [
            { value: "be", label: "Bern" },
            { value: "bs", label: "Basel", disabled: true },
          ],
        })}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(input());
    expect(await screen.findByRole("option", { name: "Basel" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(screen.getByRole("option", { name: "Bern" }));
    expect(onValueChange).toHaveBeenCalledWith("be", expect.anything());
    expect(input()).toHaveValue("Bern");
  });

  it("never lets a late answer replace a newer one", async () => {
    const { load, asked } = byHand();
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} load={load} />);
    await typeInto("ad");
    expect(asked.map(({ query }) => query)).toEqual(["a", "ad"]);
    expect(asked[0]?.signal.aborted).toBe(true);
    await asked[1]?.answer([ada, adil]);
    await asked[0]?.answer([bea]);
    expect(options()).toEqual(["Ada Berg", "Adil Kaya"]);
  });

  it("keeps the old options while it searches, and never takes one of them for a new text", async () => {
    const { load, asked } = byHand();
    const onValueChange = vi.fn();
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <AsyncCombobox<Person>
          {...byId}
          aria-label="Person"
          delay={0}
          load={load}
          onValueChange={onValueChange}
        />
      </form>,
    );
    await typeInto("a");
    await asked[0]?.answer([ada, adil]);
    await userEvent.keyboard("d");
    expect(options()).toEqual(["Ada Berg", "Adil Kaya"]);
    expect(document.querySelector("[data-slot=async-combobox-line]")).toBeInTheDocument();
    expect(document.querySelector("[data-slot=async-combobox-waiting]")).toBeNull();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input()).toHaveValue("ad");
    await asked[1]?.answer([adil]);
    expect(document.querySelector("[data-slot=async-combobox-line]")).toBeNull();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange.mock.calls).toEqual([["p2", expect.anything()]]);
    expect(input()).toHaveValue("Adil Kaya");
  });

  it("loads more by the arrow keys, and the highlight stays where it is", async () => {
    const { load, asked } = byHand();
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" load={load} />);
    await userEvent.click(input());
    await asked[0]?.answer(many.slice(0, 5), "5");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(load).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{ArrowDown}");
    expect(load).toHaveBeenCalledTimes(2);
    expect(asked[1]).toMatchObject({ query: "", cursor: "5" });
    const highlighted = () => document.querySelector("[role=option][data-highlighted]");
    // The fifth isn't the last one, so it doesn't lead back to the first.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(highlighted()).toHaveTextContent("No 5");
    await asked[1]?.answer(many.slice(5, 8));
    expect(options()).toHaveLength(8);
    expect(highlighted()).toHaveTextContent("No 5");
    await userEvent.keyboard("{ArrowDown}");
    expect(highlighted()).toHaveTextContent("No 6");
    // Now the list has an end, and goes round.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(highlighted()).toHaveTextContent("No 1");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("loads more when the end of the list comes into view, one page at a time", async () => {
    const { load, asked } = byHand();
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" load={load} />);
    await userEvent.click(input());
    await asked[0]?.answer(many.slice(0, 5), "5");
    const last = () => screen.getAllByRole("option").at(-1) as HTMLElement;
    expect(last()).toHaveAttribute("aria-setsize", "-1");
    expect(last()).toHaveAttribute("aria-posinset", "5");
    act(() => {
      triggerIntersection(last(), true);
      triggerIntersection(last(), true);
    });
    expect(load).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Loading more")).toBeInTheDocument();
    // The server has got a new one in the meantime: the fifth comes a second time.
    await asked[1]?.answer(many.slice(4, 8));
    expect(options()).toEqual(many.slice(0, 8).map(nameOf));
    expect(last()).not.toHaveAttribute("aria-setsize");
    act(() => triggerIntersection(last(), true));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("goes on by itself after a page with nothing on it", async () => {
    const { load, asked } = byHand();
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" load={load} />);
    await userEvent.click(input());
    await asked[0]?.answer([], "2");
    expect(asked[1]).toMatchObject({ cursor: "2" });
    expect(screen.queryByText("No results")).toBeNull();
    await asked[1]?.answer([ada]);
    expect(options()).toEqual(["Ada Berg"]);
  });

  it("keeps the name of the chosen one through other searches, and shows all when it opens again", async () => {
    const load = vi.fn(loadMany);
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} load={load} />);
    await userEvent.click(input());
    await userEvent.click(await screen.findByRole("option", { name: "No 3" }));
    expect(input()).toHaveValue("No 3");
    await userEvent.click(input());
    // From what is known, without a request: neither "No 3" nor nothing was searched for.
    expect(options()).toHaveLength(10);
    expect(screen.getByRole("option", { name: "No 3" })).toHaveAttribute("aria-selected", "true");
    expect(load).toHaveBeenCalledTimes(1);
    await userEvent.type(input(), "{Backspace}40");
    await waitFor(() => expect(options()).toEqual(["No 40"]));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(input()).toHaveValue("No 3"));
  });

  it("shows the first page at once when the text is deleted", async () => {
    const load = vi.fn(loadMany);
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} showClear load={load} />);
    await userEvent.click(input());
    await waitFor(() => expect(options()).toHaveLength(10));
    await userEvent.type(input(), "40");
    await waitFor(() => expect(options()).toEqual(["No 40"]));
    const { length } = load.mock.calls;
    await userEvent.clear(input());
    expect(options()).toHaveLength(10);
    expect(load).toHaveBeenCalledTimes(length);
  });

  it("offers to try again after an error, by Tab and by the arrow key, and keeps the text", async () => {
    const { load, asked } = byHand();
    const onError = vi.fn();
    render(
      <>
        <AsyncCombobox<Person>
          {...byId}
          aria-label="Person"
          delay={0}
          load={load}
          onError={onError}
        />
        <button type="button">After</button>
      </>,
    );
    await typeInto("a");
    await asked[0]?.fail();
    expect(onError.mock.calls).toEqual([[new Error("offline")]]);
    expect(said()).toBe("Could not load");
    const again = () => screen.getByRole("button", { name: "Try again" });
    await userEvent.tab();
    expect(again()).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(input()).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(again()).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(input()).toHaveFocus();
    expect(input()).toHaveValue("a");
    expect(asked[1]).toMatchObject({ query: "a" });
    await asked[1]?.answer(many.slice(0, 5), "5");
    expect(options()).toHaveLength(5);

    // A further page: those that are there stay.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
    await asked[2]?.fail();
    expect(options()).toHaveLength(5);
    expect(said()).toBe("Could not load");
    await userEvent.keyboard("{ArrowDown}");
    expect(again()).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(input()).toHaveFocus();
    await userEvent.click(again());
    expect(input()).toHaveFocus();
    expect(asked[3]).toMatchObject({ query: "a", cursor: "5" });
    await asked[3]?.answer([bea]);
    expect(options()).toHaveLength(6);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("writes an error to the console when nobody takes it, and says nothing of a request it dropped", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { load, asked } = byHand();
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} load={load} />);
    await typeInto("ad");
    await asked[0]?.fail();
    expect(error).not.toHaveBeenCalled();
    await asked[1]?.fail();
    expect(error.mock.calls).toEqual([[new Error("offline")]]);
  });

  it("says that it loads only when the answer takes its time", () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} load={byHand().load} />);
    act(() => input().focus());
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(list()).toBeInTheDocument();
    expect(said()).toBe("");
    act(() => vi.advanceTimersByTime(1000));
    expect(said()).toBe("Loading");
  });

  it("says each state of the list", async () => {
    const { load, asked } = byHand();
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} load={load} />);
    await userEvent.click(input());
    const region = document.querySelector("[data-slot=async-combobox-status]");
    expect(region).toHaveAttribute("role", "status");
    await waitFor(() => expect(said()).toBe("Loading"));
    await asked[0]?.answer(many.slice(0, 20), "20");
    expect(said()).toBe("20 results, more below");
    expect(screen.getByText("Showing 20")).toHaveAttribute("aria-hidden", "true");
    await userEvent.type(input(), "a");
    // The old ones are still there, and nothing jumps below them.
    expect(screen.getByText("Showing 20")).toBeInTheDocument();
    await waitFor(() => expect(said()).toBe("Loading"));
    await asked[1]?.answer([ada]);
    expect(said()).toBe("1 result");
    expect(screen.queryByText("Showing 1")).toBeNull();
    await userEvent.type(input(), "x");
    await asked[2]?.answer([]);
    expect(said()).toBe("No results");
    await userEvent.type(input(), "y");
    await asked[3]?.fail();
    expect(said()).toBe("Could not load");
    expect(document.querySelector("[data-slot=async-combobox-status]")).toBe(region);
  });

  it("asks for enough letters first", async () => {
    const { load, asked } = byHand();
    render(
      <AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} minLength={3} load={load} />,
    );
    await userEvent.click(input());
    expect(said()).toBe("Type at least 3 letters");
    await userEvent.type(input(), "ad");
    expect(said()).toBe("Type at least 3 letters");
    expect(load).not.toHaveBeenCalled();
    await userEvent.type(input(), "a");
    expect(asked[0]).toMatchObject({ query: "ada" });
    await asked[0]?.answer([ada]);
    expect(options()).toEqual(["Ada Berg"]);
    await userEvent.keyboard("{Backspace}");
    expect(options()).toEqual([]);
    expect(said()).toBe("Type at least 3 letters");
  });

  it("loads the item of a value that came alone, and shows the value when it can't", async () => {
    let bring = (_: Person | null) => {};
    const loadItem = vi.fn(
      () =>
        new Promise<Person | null>((resolve) => {
          bring = resolve;
        }),
    );
    const load = async () => ({ items: [] });
    const { rerender } = render(
      <form aria-label="Task">
        <AsyncCombobox<Person>
          {...byId}
          aria-label="Person"
          name="person"
          placeholder="e.g. Ada"
          defaultValue="p1"
          load={load}
          loadItem={loadItem}
        />
      </form>,
    );
    expect(loadItem).toHaveBeenCalledWith("p1", { signal: expect.any(AbortSignal) });
    expect(input()).toHaveValue("");
    expect(input()).toHaveAttribute("placeholder", "Loading");
    expect(dataOf(screen.getByRole("form"))).toEqual([["person", "p1"]]);
    await act(async () => bring(ada));
    expect(input()).toHaveValue("Ada Berg");
    expect(input()).toHaveAttribute("placeholder", "e.g. Ada");
    expect(loadItem).toHaveBeenCalledTimes(1);

    const onError = vi.fn();
    const alone = (key: string, props: object) => (
      <AsyncCombobox<Person>
        key={key}
        {...byId}
        aria-label="Person"
        load={load}
        onError={onError}
        value="p9"
        {...props}
      />
    );
    rerender(alone("nobody", { loadItem: async () => null }));
    await waitFor(() => expect(input()).toHaveValue("p9"));
    expect(onError).not.toHaveBeenCalled();
    rerender(
      alone("throws", {
        loadItem: () => {
          throw new Error("offline");
        },
      }),
    );
    await waitFor(() => expect(input()).toHaveValue("p9"));
    expect(onError.mock.calls).toEqual([[new Error("offline")]]);
    rerender(alone("without", {}));
    expect(input()).toHaveValue("p9");
    rerender(alone("known", { knownItems: [person("p9", "Ida Moe")] }));
    expect(input()).toHaveValue("Ida Moe");
  });

  it("takes known items that come later, with the value or after it", () => {
    const view = (value: string | null, knownItems: Person[]) => (
      <AsyncCombobox<Person>
        {...byId}
        aria-label="Person"
        load={async () => ({ items: [] })}
        value={value}
        knownItems={knownItems}
      />
    );
    const { rerender } = render(view(null, []));
    rerender(view("p1", [ada]));
    expect(input()).toHaveValue("Ada Berg");
    rerender(view("p2", [ada]));
    expect(input()).toHaveValue("p2");
    rerender(view("p2", [ada, adil]));
    expect(input()).toHaveValue("Adil Kaya");
    // Taken away again, the name stays.
    rerender(view("p2", []));
    expect(input()).toHaveValue("Adil Kaya");
  });

  it("takes several, and shows those that are chosen first when it opens again", async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Task">
        <AsyncCombobox<Person, true>
          {...byId}
          multiple
          aria-label="Person"
          name="person"
          delay={0}
          load={loadMany}
          knownItems={[ada]}
          defaultValue={["p1"]}
          onValueChange={onValueChange}
        />
      </form>,
    );
    expect(screen.getByRole("button", { name: "Remove Ada Berg", hidden: true })).toBeVisible();
    await userEvent.click(input());
    await waitFor(() => expect(options()).toHaveLength(11));
    expect(options()[0]).toBe("Ada Berg");
    await userEvent.type(input(), "no 31");
    await waitFor(() => expect(options()).toEqual(["No 31"]));
    await userEvent.keyboard("{Enter}");
    const [value, details] = onValueChange.mock.calls[0] as [
      string[],
      AsyncComboboxDetails<Person>,
    ];
    expect(value).toEqual(["p1", "n31"]);
    expect(details.items).toEqual([ada, many[30]]);
    expect(dataOf(document.querySelector("form") as HTMLElement)).toEqual([
      ["person", "p1"],
      ["person", "n31"],
    ]);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await userEvent.click(input());
    await waitFor(() => expect(options()).toHaveLength(12));
    expect(options().slice(0, 3)).toEqual(["Ada Berg", "No 31", "No 1"]);
    expect(screen.getByText("Showing 12")).toBeInTheDocument();
    // Taken back, it keeps its place until the list closes.
    await userEvent.click(screen.getByRole("option", { name: "Ada Berg" }));
    expect(options().slice(0, 3)).toEqual(["Ada Berg", "No 31", "No 1"]);
    expect(onValueChange).toHaveBeenLastCalledWith(["n31"], expect.anything());
  });

  it("tells two with the same name apart, also while their names load", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const twins = [ada, person("p9", "Ada Berg")];
    const found = new Map(twins.map((one) => [one.id, one]));
    const onValueChange = vi.fn();
    render(
      <AsyncCombobox<Person, true>
        {...byId}
        multiple
        aria-label="Person"
        load={async () => ({ items: twins })}
        loadItem={async (id) => found.get(id)}
        defaultValue={["p1", "p9"]}
        onValueChange={onValueChange}
      />,
    );
    const remove = await screen.findAllByRole("button", { name: "Remove Ada Berg" });
    expect(remove).toHaveLength(2);
    await userEvent.click(remove[1] as HTMLElement);
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(["p1"]);
    await userEvent.click(input());
    expect(await screen.findAllByRole("option", { name: "Ada Berg" })).toHaveLength(2);
    expect(screen.getAllByRole("option", { selected: true })).toHaveLength(1);
    expect(error).not.toHaveBeenCalled();
  });

  it("can be controlled, and a change can be refused", async () => {
    render(<Two />);
    // No page has come yet that would know the name.
    expect(input()).toHaveValue("p1");
    await userEvent.click(input());
    await screen.findByRole("option", { name: "Ada Berg" });
    expect(input()).toHaveValue("Ada Berg");
    await userEvent.click(screen.getByRole("option", { name: "Adil Kaya" }));
    expect(input()).toHaveValue("Ada Berg");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Bea" }));
    expect(input()).toHaveValue("Bea Lind");
  });

  it("goes back to where it began when its form resets", async () => {
    render(
      <form aria-label="Task">
        <AsyncCombobox<Person>
          {...byId}
          aria-label="Person"
          name="one"
          load={loadMany}
          knownItems={[ada]}
          defaultValue="p1"
        />
        <AsyncCombobox<Person, true>
          {...byId}
          multiple
          aria-label="Several"
          name="some"
          load={loadMany}
        />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    await userEvent.click(input());
    await userEvent.click(await screen.findByRole("option", { name: "No 2" }));
    await userEvent.click(screen.getByRole("combobox", { name: "Several" }));
    await userEvent.click(await screen.findByRole("option", { name: "No 4" }));
    await userEvent.keyboard("{Escape}");
    expect(dataOf(form)).toEqual([
      ["one", "n2"],
      ["some", "n4"],
    ]);
    act(() => form.reset());
    await waitFor(() => expect(input()).toHaveValue("Ada Berg"));
    expect(dataOf(form)).toEqual([["one", "p1"]]);
  });

  it("draws an option once, however much is typed and loaded after it", async () => {
    const renderItem = vi.fn(nameOf);
    const { load, asked } = byHand();
    render(
      <AsyncCombobox<Person>
        {...byId}
        aria-label="Person"
        delay={0}
        load={load}
        renderItem={renderItem}
      />,
    );
    await userEvent.click(input());
    const crowd = Array.from({ length: 300 }, (_, index) => person(`c${index}`, `Name ${index}`));
    await asked[0]?.answer(crowd.slice(0, 200), "200");
    expect(renderItem).toHaveBeenCalledTimes(200);
    renderItem.mockClear();
    await userEvent.type(input(), "na");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}");
    expect(renderItem).not.toHaveBeenCalled();
    await asked.at(-1)?.answer(crowd.slice(0, 200), "200");
    expect(renderItem).not.toHaveBeenCalled();
    act(() => triggerIntersection(screen.getAllByRole("option").at(-1) as HTMLElement, true));
    await asked.at(-1)?.answer(crowd.slice(200), "300");
    expect(renderItem).toHaveBeenCalledTimes(100);
  });

  it("closes the list with Escape, and the dialog around it with the next one", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Assign</DialogTitle>
          <AsyncCombobox<Person> {...byId} aria-label="Person" load={async () => ({ items: [] })} />
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(input());
    await waitFor(() => expect(said()).toBe("No results"));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("can be open from the start, and opened from outside", async () => {
    const load = vi.fn(loadMany);
    const { rerender } = render(
      <AsyncCombobox<Person> {...byId} aria-label="Person" defaultOpen load={load} />,
    );
    await waitFor(() => expect(options()).toHaveLength(10));
    const from = (open: boolean) => (
      <AsyncCombobox<Person> key="two" {...byId} aria-label="Person" open={open} load={load} />
    );
    load.mockClear();
    rerender(from(false));
    expect(load).not.toHaveBeenCalled();
    rerender(from(true));
    await waitFor(() => expect(options()).toHaveLength(10));
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("hands its ref and the other props to the input, and its classes to the frame", () => {
    const ref = createRef<HTMLInputElement>();
    const onKeyDown = vi.fn();
    render(
      <AsyncCombobox<Person>
        {...byId}
        ref={ref}
        aria-label="Person"
        load={loadMany}
        size="lg"
        showClear
        value="n1"
        labels={{ open: "Show people", clear: "Nobody" }}
        className="w-40"
        onKeyDown={onKeyDown}
      />,
    );
    expect(ref.current).toBe(input());
    fireEvent.keyDown(input(), { key: "a" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(input().closest("[data-slot=combobox-frame]")).toHaveClass("w-40");
    expect(screen.getByRole("button", { name: "Show people" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nobody" })).toBeInTheDocument();
  });

  it("hydrates without a word", async () => {
    const page = (
      <StrictMode>
        <AsyncCombobox<Person>
          {...byId}
          aria-label="Person"
          defaultValue="p1"
          load={loadMany}
          loadItem={async () => ada}
        />
        <AsyncCombobox<Person, true>
          {...byId}
          multiple
          aria-label="Several"
          defaultValue={["p1", "p2"]}
          knownItems={[ada, adil]}
          load={loadMany}
        />
      </StrictMode>
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(page);
    expect(box.innerHTML).toContain("Adil Kaya");
    const root = await act(async () => hydrateRoot(box, page));
    await waitFor(() => expect(input()).toHaveValue("Ada Berg"));
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
  });

  it("passes axe in each of its states", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { load, asked } = byHand();
    render(<AsyncCombobox<Person> {...byId} aria-label="Person" delay={0} load={load} />);
    await userEvent.click(input());
    await expectNoA11yViolations(document.body);
    await asked[0]?.answer(many.slice(0, 5), "5");
    await expectNoA11yViolations(document.body);
    await userEvent.type(input(), "a");
    await asked[1]?.fail();
    await expectNoA11yViolations(document.body);
    expect(within(document.body).getByRole("button", { name: "Try again" })).toBeVisible();
  });
});
