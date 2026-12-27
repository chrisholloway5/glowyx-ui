import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  TransferList,
  TransferListActions,
  type TransferListItem,
  TransferListPanel,
  type TransferListProps,
} from "./transfer-list.js";

const items: TransferListItem[] = [
  { value: "read", label: "Read articles" },
  { value: "write", label: "Write articles" },
  { value: "publish", label: "Publish articles", description: "On the site" },
  { value: "invite", label: "Invite people" },
  { value: "billing", label: "See invoices", disabled: true },
];
const list = (name: string) => screen.getByRole("listbox", { name });
const names = (name: string) =>
  within(list(name))
    .queryAllByRole("option")
    .map((option) => option.textContent);
const option = (name: string | RegExp) => screen.getByRole("option", { name });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const setup = (props?: Partial<TransferListProps>) =>
  render(<TransferList aria-label="Rights" items={items} {...props} />);
const inForm = (props?: Partial<TransferListProps>) =>
  render(
    <Form aria-label="Role">
      <Field name="rights">
        <FieldLabel>Rights</FieldLabel>
        <TransferList items={items} {...props} />
        <FieldDescription>What an editor may do.</FieldDescription>
        <FieldError match="valueMissing">Choose a right.</FieldError>
      </Field>
      <button type="submit">Save</button>
      <button type="reset">Start again</button>
    </Form>,
  );
const data = () => new FormData(document.querySelector("form") as HTMLFormElement).getAll("rights");

function Owner({ start = [], ...props }: Partial<TransferListProps> & { start?: string[] }) {
  const [value, setValue] = useState<readonly string[]>(start);
  return (
    <>
      <TransferList
        aria-label="Rights"
        items={items}
        {...props}
        value={value}
        onValueChange={setValue}
      />
      <output>{value.join()}</output>
    </>
  );
}
const held = () => document.querySelector("output")?.textContent;

/** Runs `act` and gives what is read aloud after it. */
async function heard(run: (user: ReturnType<typeof userEvent.setup>) => Promise<void>) {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    await run(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    act(() => void vi.advanceTimersByTime(600));
    return document.querySelector("[data-slot=transfer-list] > [data-slot=announcer]")?.textContent;
  } finally {
    vi.useRealTimers();
  }
}

describe("TransferList", () => {
  it("moves what is ticked, says how many, and leaves nothing ticked", async () => {
    const onValueChange = vi.fn();
    setup({ defaultValue: ["write"], onValueChange });
    expect(names("Available")).toEqual([
      "Read articles",
      "Publish articles On the site",
      "Invite people",
      "See invoices",
    ]);
    expect(button("Move to Chosen")).toBeDisabled();
    await userEvent.click(option("Invite people"));
    await userEvent.click(option("Read articles"));
    expect(list("Available").closest("[data-side]")).toHaveTextContent("2 of 4 ticked");
    await userEvent.click(button("Move 2 to Chosen"));
    // In their usual places, not at the end.
    expect(names("Chosen")).toEqual(["Read articles", "Write articles", "Invite people"]);
    expect(screen.queryAllByRole("option", { selected: true })).toEqual([]);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["read", "write", "invite"], {
      reason: "add",
      values: ["read", "invite"],
      event: expect.any(Event),
    });
    await userEvent.click(option("Write articles"));
    await userEvent.click(button("Move 1 to Available"));
    expect(names("Chosen")).toEqual(["Read articles", "Invite people"]);
    expect(names("Available")[0]).toBe("Write articles");
  });

  it("moves only what the search shows, and keeps the rest ticked", async () => {
    render(<Owner searchable />);
    await userEvent.click(option("Read articles"));
    await userEvent.click(option("Invite people"));
    const search = screen.getByRole("combobox", { name: "Search Available" });
    // The second line counts as well.
    await userEvent.type(search, "site");
    expect(names("Available")).toEqual(["Publish articles On the site"]);
    expect(button("Move to Chosen")).toBeDisabled();
    await userEvent.clear(search);
    await userEvent.type(search, "art READ");
    await userEvent.click(button("Move 1 to Chosen"));
    expect(held()).toBe("read");
    await userEvent.clear(search);
    expect(option("Invite people")).toHaveAttribute("aria-selected", "true");
  });

  it("ticks all that the search shows, and none that is disabled", async () => {
    setup({ searchable: true });
    const all = () => screen.getByRole("checkbox", { name: "Tick all in Available" });
    await userEvent.type(screen.getByRole("combobox", { name: "Search Available" }), "articles");
    await userEvent.click(all());
    expect(all()).toBeChecked();
    await userEvent.clear(screen.getByRole("combobox", { name: "Search Available" }));
    expect(all()).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(all());
    expect(button("Move 4 to Chosen")).toBeEnabled();
    expect(option("See invoices")).toHaveAttribute("aria-selected", "false");
    await userEvent.click(all());
    expect(button("Move to Chosen")).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Tick all in Chosen" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("moves one with a double click or Enter, whatever is ticked", async () => {
    render(<Owner />);
    await userEvent.click(option("Read articles"));
    await userEvent.dblClick(option("Invite people"));
    expect(held()).toBe("invite");
    expect(option("Read articles")).toHaveAttribute("aria-selected", "true");
    act(() => list("Chosen").focus());
    await userEvent.keyboard("{Enter}");
    expect(held()).toBe("");
    await userEvent.dblClick(option("See invoices"));
    expect(held()).toBe("");
  });

  it("never loses the focus to a button that is out of use", async () => {
    setup({ sortable: true });
    await userEvent.click(option("Read articles"));
    button("Move 1 to Chosen").focus();
    await userEvent.keyboard("{Enter}");
    expect(list("Available")).toHaveFocus();
    await userEvent.dblClick(option("Write articles"));
    await userEvent.dblClick(option("Invite people"));
    await userEvent.click(option("Invite people"));
    button("Move 1 up").focus();
    await userEvent.keyboard("{Enter}");
    expect(button("Move 1 up")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(names("Chosen")).toEqual(["Invite people", "Read articles", "Write articles"]);
    expect(button("Move 1 up")).toBeDisabled();
    expect(list("Chosen")).toHaveFocus();
  });

  it("leaves the focus in the search, to look for the next one", async () => {
    render(<Owner searchable />);
    const search = screen.getByRole("combobox", { name: "Search Available" });
    await userEvent.type(search, "invite{Enter}");
    expect(held()).toBe("invite");
    expect(search).toHaveFocus();
    await userEvent.clear(search);
    await userEvent.type(search, "write{Enter}");
    expect(held()).toBe("write,invite");
  });

  it("draws the rows of a list again only when that list changes", async () => {
    const renderItem = vi.fn((item: TransferListItem) => item.label);
    setup({ defaultValue: ["write", "invite"], searchable: true, renderItem });
    renderItem.mockClear();
    await userEvent.click(option("Read articles"));
    expect(renderItem).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole("combobox", { name: "Search Available" }), "r");
    const drawn = new Set(renderItem.mock.calls.map(([item]) => item.value));
    expect(drawn).not.toContain("write");
    expect(drawn).not.toContain("invite");
  });

  it("says each move with the new count", async () => {
    setup({ defaultValue: ["write"] });
    expect(
      await heard(async (user) => {
        await user.click(option("Read articles"));
        await user.click(option("Invite people"));
        await user.click(button("Move 2 to Chosen"));
      }),
    ).toBe("2 moved, 3 chosen");
  });

  it("puts new ones last when the order counts, and moves several together", async () => {
    render(<Owner sortable start={["invite"]} />);
    await userEvent.click(option("Read articles"));
    await userEvent.click(option("Write articles"));
    await userEvent.click(button("Move 2 to Chosen"));
    expect(held()).toBe("invite,read,write");
    await userEvent.click(option("Read articles"));
    await userEvent.click(option("Write articles"));
    expect(button("Move 2 down")).toBeDisabled();
    await userEvent.click(button("Move 2 up"));
    expect(held()).toBe("read,write,invite");
    expect(button("Move 2 up")).toBeDisabled();
    await userEvent.click(option("Write articles"));
    await userEvent.click(button("Move 1 down"));
    expect(held()).toBe("write,read,invite");
    expect(await heard((user) => user.click(button("Move 1 down")))).toBe("Now at 3 of 3");
  });

  it("keeps the places of those that the search hides while others are sorted", async () => {
    render(<Owner sortable searchable start={["read", "invite", "write", "publish"]} />);
    await userEvent.type(screen.getByRole("combobox", { name: "Search Chosen" }), "articles");
    await userEvent.click(option("Write articles"));
    await userEvent.click(button("Move 1 up"));
    expect(held()).toBe("write,invite,read,publish");
  });

  it("stops at max, and says why", async () => {
    render(<Owner max={2} start={["invite"]} />);
    expect(list("Chosen")).toHaveAccessibleDescription("At most 2 can be chosen.");
    await userEvent.click(option("Read articles"));
    expect(button("Move 1 to Chosen")).toBeEnabled();
    expect(await heard((user) => user.click(option("Write articles")))).toBe(
      "Only 1 more can be chosen.",
    );
    expect(button("Move 2 to Chosen")).toBeDisabled();
    expect(button("Move 2 to Chosen")).toHaveAccessibleDescription("Only 1 more can be chosen.");
    await userEvent.click(option("Write articles"));
    await userEvent.click(button("Move 1 to Chosen"));
    expect(held()).toBe("read,invite");
    expect(await heard((user) => user.dblClick(option("Write articles")))).toBe(
      "At most 2 can be chosen.",
    );
    expect(held()).toBe("read,invite");
  });

  it("moves with one press when instant", async () => {
    render(<Owner actions="instant" max={2} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(list("Available")).toHaveAccessibleDescription("Press an entry to move it to Chosen.");
    await userEvent.click(option("Invite people"));
    expect(held()).toBe("invite");
    // The focus stays in the list, at the next one.
    expect(list("Available")).toHaveFocus();
    await userEvent.keyboard("{Home}{Enter}");
    expect(held()).toBe("read,invite");
    expect(await heard((user) => user.click(option("Write articles")))).toBe(
      "At most 2 can be chosen.",
    );
    expect(held()).toBe("read,invite");
    await userEvent.click(option("Read articles"));
    expect(held()).toBe("invite");
  });

  it("shows a value without an entry, and what the server no longer finds", async () => {
    const found = (values: string[]) => items.filter(({ value }) => values.includes(value));
    const onSearch = vi.fn();
    const props = { onSearch, defaultValue: ["old-right"] };
    const { rerender } = render(
      <TransferList aria-label="Rights" items={found(["read", "write"])} {...props} />,
    );
    expect(names("Chosen")).toEqual(["old-right"]);
    await userEvent.dblClick(option("Write articles"));
    await userEvent.type(screen.getByRole("combobox", { name: "Search Available" }), "inv");
    // The server looks, so the list stays as it is.
    expect(names("Available")).toEqual(["Read articles"]);
    await waitFor(() => expect(onSearch).toHaveBeenCalledExactlyOnceWith("inv"));
    rerender(<TransferList aria-label="Rights" items={[]} loading {...props} />);
    expect(screen.getByText("Loading", { selector: "[data-slot=listbox-empty]" })).toBeVisible();
    rerender(<TransferList aria-label="Rights" items={found(["invite"])} {...props} />);
    expect(names("Available")).toEqual(["Invite people"]);
    await userEvent.dblClick(option("Invite people"));
    expect(names("Chosen")).toEqual(["old-right", "Write articles", "Invite people"]);
  });

  it("sends the values in their order, and goes back on a reset", async () => {
    inForm({ sortable: true, defaultValue: ["write", "read"] });
    expect(data()).toEqual(["write", "read"]);
    await userEvent.dblClick(option("Invite people"));
    await userEvent.click(option("Write articles"));
    expect(data()).toEqual(["write", "read", "invite"]);
    await userEvent.click(button("Start again"));
    await waitFor(() => expect(data()).toEqual(["write", "read"]));
    expect(button("Move to Available")).toBeDisabled();
  });

  it("belongs to its Field, and leads people to the first list when nothing is chosen", async () => {
    const { container } = inForm({ required: true });
    expect(screen.getByRole("group", { name: "Rights" })).toHaveAccessibleDescription(
      "What an editor may do.",
    );
    await userEvent.click(button("Save"));
    expect(screen.getByText("Choose a right.")).toBeVisible();
    expect(list("Available")).toHaveFocus();
    expect(list("Chosen")).toBeInvalid();
    expect(list("Available")).not.toBeInvalid();
    await userEvent.dblClick(option("Read articles"));
    await waitFor(() => expect(list("Chosen")).not.toBeInvalid());
    await expectNoA11yViolations(container);
  });

  it("can't be changed while it is disabled or read-only", async () => {
    const onValueChange = vi.fn();
    const props = { defaultValue: ["read"], sortable: true, onValueChange, name: "rights" };
    const { unmount } = inForm({ ...props, disabled: true });
    expect(data()).toEqual([]);
    expect(list("Chosen")).toHaveAttribute("aria-disabled", "true");
    unmount();
    inForm({ ...props, readOnly: true });
    expect(data()).toEqual(["read"]);
    await userEvent.dblClick(option("Read articles"));
    act(() => list("Chosen").focus());
    await userEvent.keyboard("{Enter} ");
    for (const each of screen.getAllByRole("button", { name: /^Move/ })) {
      expect(each).toBeDisabled();
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("draws rows and parts of yours, in your words", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <TransferList
        ref={ref}
        aria-label="Team"
        className="mine"
        items={items.map((item, i) => ({ ...item, city: i ? "Porto" : "Lyon" }))}
        titles={["Everyone", "In the team"]}
        labels={{ empty: () => "Nobody" }}
        renderItem={(item) => `${item.label} (${item.city})`}
      >
        <TransferListPanel side="end" />
        <TransferListActions>
          <span>Up to you</span>
        </TransferListActions>
        <TransferListPanel side="start" />
      </TransferList>,
    );
    expect(ref.current).toHaveClass("mine");
    expect(option("Read articles (Lyon)")).toBeVisible();
    expect(screen.getAllByRole("listbox")[0]).toHaveAccessibleName("In the team");
    expect(screen.getAllByText("Nobody")).toHaveLength(2);
    expect(screen.getByText("Up to you")).toBeVisible();
    expect(button("Move to In the team")).toBeDisabled();
  });

  it("refuses its parts outside of it, and renders on a server", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TransferListActions />)).toThrow("inside a <TransferList>");
    expect(renderToString(<TransferList aria-label="Rights" items={items} />)).toContain(
      "Read articles",
    );
  });
});
