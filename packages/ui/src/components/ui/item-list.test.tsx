import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemListGroup,
  type ItemListProps,
  ItemMedia,
  ItemMeta,
  type ItemProps,
  ItemTitle,
} from "./item-list.js";

afterEach(() => {
  getSelection()?.removeAllRanges();
});

function Person({
  name = "Ana Silva",
  onRemove,
  ...props
}: ItemProps & { name?: string; onRemove?: () => void }) {
  return (
    <Item data-testid={name} {...props}>
      <ItemMedia>
        <svg aria-hidden="true" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{name}</ItemTitle>
        <ItemDescription>Design lead</ItemDescription>
      </ItemContent>
      <ItemMeta>Lisbon</ItemMeta>
      <ItemActions>
        <Button onClick={onRemove} aria-label={`Remove ${name}`}>
          Remove
        </Button>
      </ItemActions>
    </Item>
  );
}

/** Keeps the browser of the test on its page, as a router does. */
const stay = (event: { preventDefault: () => void }) => event.preventDefault();

describe("ItemList", () => {
  it("is a list that says so, with a row for each item", async () => {
    const { container } = render(
      <ItemList aria-label="Team">
        <Person />
        <Person name="Ben Okafor" />
      </ItemList>,
    );
    const list = screen.getByRole("list", { name: "Team" });
    // Without bullets, Safari only believes the attribute.
    expect(list).toHaveAttribute("role", "list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it("names the rows of a group with its heading", async () => {
    const { container } = render(
      <ItemList aria-label="People">
        <ItemListGroup label="A" headingLevel={2} sticky>
          <Person />
        </ItemListGroup>
        <ItemListGroup label="B" headingLevel={2}>
          <Person name="Ben Okafor" />
        </ItemListGroup>
      </ItemList>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "A" })).toBeInTheDocument();
    const group = screen.getByRole("list", { name: "B" });
    expect(group).toHaveAttribute("role", "list");
    expect(within(group).getByText("Ben Okafor")).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("passes props, classes and refs on, and renders on a server", () => {
    const list = createRef<HTMLElement>();
    const item = createRef<HTMLElement>();
    const title = createRef<HTMLElement>();
    const tree = (
      <ItemList ref={list} className="mine" variant="card" size="lg" columns="auto">
        <Item ref={item} id="row">
          <ItemContent>
            <ItemTitle ref={title} render={<h3 />}>
              Ana
            </ItemTitle>
          </ItemContent>
        </Item>
      </ItemList>
    );
    render(tree);
    expect(list.current).toHaveClass("mine");
    expect(list.current).toHaveAttribute("data-variant", "card");
    expect(item.current).toHaveAttribute("id", "row");
    expect(title.current?.tagName).toBe("H3");
    expect(renderToString(tree)).toContain('data-slot="item-title"');
  });
});

describe("Item that is pressed", () => {
  it("has its title for a link, with no control inside another", async () => {
    const { container } = render(
      <ItemList>
        <Person href="/people/ana" />
      </ItemList>,
    );
    const link = screen.getByRole("link", { name: "Ana Silva" });
    expect(link).toHaveAttribute("href", "/people/ana");
    expect(container.querySelector(":is(a,button) :is(a,button)")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("does not open when one of its actions is pressed", async () => {
    const [open, remove, choose] = [vi.fn(), vi.fn(), vi.fn()];
    render(
      <ItemList onSelectedValueChange={choose}>
        <Person value="ana" onClick={open} onRemove={remove} />
      </ItemList>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove Ana Silva" }));
    expect(remove).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
    expect(choose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Ana Silva" }));
    expect(open).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
  });

  it("opens from its description too, with the keys that were held", () => {
    const open = vi.fn((event) => {
      stay(event);
      return [event.ctrlKey, event.currentTarget.tagName];
    });
    render(<Person href="/people/ana" onClick={open} />);
    fireEvent.click(screen.getByText("Design lead"), { ctrlKey: true });
    expect(open).toHaveBeenCalledOnce();
    expect(open).toHaveReturnedWith([true, "A"]);
  });

  it("does not open when text in its description was selected, or a link in it pressed", () => {
    const open = vi.fn();
    render(
      <Item onClick={open}>
        <ItemContent>
          <ItemTitle>Ana Silva</ItemTitle>
          <ItemDescription>
            Design lead, <a href="#team">Team Blue</a>
          </ItemDescription>
        </ItemContent>
      </Item>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Team Blue" }));
    expect(open).not.toHaveBeenCalled();
    const text = screen.getByText(/Design lead/);
    getSelection()?.selectAllChildren(text);
    fireEvent.click(text);
    expect(open).not.toHaveBeenCalled();
    getSelection()?.removeAllRanges();
    fireEvent.click(text);
    expect(open).toHaveBeenCalledOnce();
  });

  it("renders a router's link, which keeps the row's address", async () => {
    const open = vi.fn(stay);
    render(
      <Item href="/people/ana" onClick={open}>
        <ItemTitle render={<a href="/people/ana" data-router="" />}>Ana Silva</ItemTitle>
      </Item>,
    );
    const link = screen.getByRole("link", { name: "Ana Silva" });
    expect(link).toHaveAttribute("data-router");
    await userEvent.click(link);
    expect(open).toHaveBeenCalledOnce();
  });

  it.each([
    ["a link", { href: "/people/ana" }],
    ["a button", {}],
  ])("can't be pressed while disabled: %s", async (_, props) => {
    const [open, choose] = [vi.fn(), vi.fn()];
    render(
      <ItemList onSelectedValueChange={choose}>
        <Person value="ana" disabled onClick={open} {...props} />
      </ItemList>,
    );
    const title = screen.getByText("Ana Silva");
    expect(title).not.toHaveAttribute("href");
    fireEvent.click(title);
    fireEvent.click(screen.getByText("Design lead"));
    expect(open).not.toHaveBeenCalled();
    expect(choose).not.toHaveBeenCalled();
    expect(screen.getByTestId("Ana Silva")).toHaveAttribute("data-disabled");
  });
});

const people = (props: ItemListProps) => (
  <ItemList {...props}>
    <Person value="ana" />
    <Person value="ben" name="Ben Okafor" />
  </ItemList>
);

function Held({ take }: { take: boolean }) {
  const [value, setValue] = useState<string | null>(null);
  return people({
    selectedValue: value,
    onSelectedValueChange: (next) => take && setValue(next),
  });
}

describe("the chosen Item", () => {
  const current = () =>
    screen.getAllByRole("button").filter((each) => each.getAttribute("aria-current") === "true");

  it("follows a press and the keyboard", async () => {
    const choose = vi.fn();
    render(people({ defaultSelectedValue: "ana", onSelectedValueChange: choose }));
    expect(current()).toEqual([screen.getByRole("button", { name: "Ana Silva" })]);
    await userEvent.click(screen.getByRole("button", { name: "Ana Silva" }));
    expect(choose).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "Ben Okafor" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(current()).toEqual([screen.getByRole("button", { name: "Ben Okafor" })]);
    expect(choose).toHaveBeenCalledExactlyOnceWith("ben", { event: expect.anything() });
    expect(screen.getByTestId("Ben Okafor")).toHaveAttribute("data-selected");
  });

  it("is the owner's to say", async () => {
    const { rerender } = render(<Held take={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Ana Silva" }));
    expect(current()).toHaveLength(0);
    rerender(<Held take />);
    await userEvent.click(screen.getByRole("button", { name: "Ana Silva" }));
    expect(current()).toHaveLength(1);
  });

  it("stays as it is when a link opens in another tab", () => {
    const choose = vi.fn();
    render(
      <ItemList onSelectedValueChange={choose}>
        <Person value="ana" href="#ana" />
      </ItemList>,
    );
    const link = screen.getByRole("link", { name: "Ana Silva" });
    fireEvent.click(link, { metaKey: true });
    expect(choose).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(choose).toHaveBeenCalledOnce();
    expect(link).toHaveAttribute("aria-current", "true");
  });

  it("says so on the row when there is nothing to press", () => {
    render(<Person selected />);
    expect(screen.getByRole("listitem")).toHaveAttribute("aria-current", "true");
    expect(current()).toHaveLength(0);
  });
});
