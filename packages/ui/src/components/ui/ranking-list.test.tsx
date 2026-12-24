import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DirectionProvider } from "../../lib/direction-provider.js";
import { Button } from "./button.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { RankingList, type RankingListProps } from "./ranking-list.js";

const items = [
  { value: "price", label: "Price" },
  { value: "range", label: "Range", description: "How far it goes" },
  { value: "space", label: "Space" },
  { value: "looks", label: "Looks" },
];

const Ranking = (props: Partial<RankingListProps>) => (
  <RankingList aria-label="What matters" items={items} locale="en-US" {...props} />
);
const labelsIn = (list: HTMLElement) =>
  [...list.querySelectorAll("[data-slot=ranking-list-label]")].map((label) => label.textContent);
/** The ranked ones, in order. */
const order = () => labelsIn(screen.getAllByRole("list")[0] as HTMLElement);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const place = (label: string) => screen.getByRole("textbox", { name: new RegExp(`of ${label}`) });
const spoken = (text: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((region) => region.textContent)).toContain(text),
  );

function Page() {
  const [value, setValue] = useState<string[] | null>(null);
  return (
    <>
      <Ranking controls="both" value={value} onValueChange={setValue} />
      <output>{value?.join()}</output>
    </>
  );
}

describe("RankingList", () => {
  it("shows an order that nobody has touched as no answer, until it is kept", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Ranking name="wishes" onValueChange={onValueChange} />);
    const sent = () => [...container.querySelectorAll("input[name=wishes]")];
    expect(order()).toEqual(["Price", "Range", "Space", "Looks"]);
    expect(sent()).toHaveLength(0);
    await userEvent.click(button("Keep this order"));
    expect(onValueChange.mock.calls).toEqual([[["price", "range", "space", "looks"]]]);
    expect(sent().map((input) => (input as HTMLInputElement).value)).toEqual([
      "price",
      "range",
      "space",
      "looks",
    ]);
    expect(screen.queryByRole("button", { name: "Keep this order" })).toBeNull();
    expect(container).toHaveTextContent("This is your order");
    // The focus doesn't go with the button.
    expect(place("Price")).toHaveFocus();
    await expectNoA11yViolations(container);
  });

  it("asks nobody to keep an order that is there from the start", () => {
    render(<Ranking defaultValue={["looks", "space"]} />);
    // What the answer doesn't have yet comes last.
    expect(order()).toEqual(["Looks", "Space", "Price", "Range"]);
    expect(screen.queryByText("Keep this order")).toBeNull();
    expect(screen.queryByText("This is your order")).toBeNull();
  });

  it("moves with the buttons, says so, and keeps the focus on the button", async () => {
    const onValueChange = vi.fn();
    render(<Ranking controls="buttons" onValueChange={onValueChange} />);
    await userEvent.click(button("Move Space up"));
    expect(order()).toEqual(["Price", "Space", "Range", "Looks"]);
    expect(button("Move Space up")).toHaveFocus();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(order()).toEqual(["Space", "Price", "Range", "Looks"]);
    expect(button("Move Space up")).toHaveFocus();
    expect(button("Move Space up")).toHaveAttribute("aria-disabled", "true");
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await spoken("Space, place 1 of 4");
  });

  it("moves to the number that is typed", async () => {
    const onValueChange = vi.fn();
    render(<Ranking onValueChange={onValueChange} />);
    await userEvent.click(place("Looks"));
    await userEvent.keyboard("1");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(order()).toEqual(["Looks", "Price", "Range", "Space"]);
    expect(place("Looks")).toHaveFocus();
    expect(place("Looks")).toHaveValue("1");
    // Too far is the last place, and no number is no move.
    await userEvent.clear(place("Looks"));
    await userEvent.type(place("Looks"), "99{Enter}");
    expect(order()).toEqual(["Price", "Range", "Space", "Looks"]);
    await userEvent.type(place("Price"), "x{Enter}");
    expect(place("Price")).toHaveValue("1");
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("takes a typed number when the field is left, and takes it back on Escape", async () => {
    render(<Ranking />);
    await userEvent.click(place("Price"));
    await userEvent.keyboard("3");
    await userEvent.tab();
    await waitFor(() => expect(order()).toEqual(["Range", "Space", "Price", "Looks"]));
    // The focus went on, and stays there though the row has moved.
    expect(button(/^Move Price/)).toHaveFocus();
    await userEvent.click(place("Price"));
    await userEvent.keyboard("1{Escape}");
    expect(place("Price")).toHaveValue("3");
    await userEvent.tab();
    expect(order()).toEqual(["Range", "Space", "Price", "Looks"]);
  });

  it("reads the digits of other scripts", async () => {
    render(<Ranking locale="ar-EG" />);
    expect(place("Looks")).toHaveValue("٤");
    fireEvent.change(place("Looks"), { target: { value: "٢" } });
    fireEvent.keyDown(place("Looks"), { key: "Enter" });
    expect(order()).toEqual(["Price", "Looks", "Range", "Space"]);
  });

  it("moves with the arrow keys in the number and with Alt on the handle", async () => {
    render(<Ranking />);
    act(() => place("Price").focus());
    await userEvent.keyboard("{ArrowDown}");
    expect(order()).toEqual(["Range", "Price", "Space", "Looks"]);
    expect(place("Price")).toHaveFocus();
    act(() => button("Move Price, place 2 of 4").focus());
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(order()).toEqual(["Range", "Space", "Price", "Looks"]);
    expect(button("Move Price, place 3 of 4")).toHaveFocus();
    await spoken("Price, place 3 of 4");
  });

  it("moves to the top from the handle's menu", async () => {
    render(<Ranking />);
    await userEvent.click(button(/^Move Looks/));
    expect((await screen.findAllByRole("menuitem")).map((entry) => entry.textContent)).toEqual([
      "Move up",
      "Move to the top",
    ]);
    await userEvent.click(screen.getByRole("menuitem", { name: "Move to the top" }));
    expect(order()).toEqual(["Looks", "Price", "Range", "Space"]);
  });

  it("lets people choose the few that they rank", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Ranking max={2} onValueChange={onValueChange} />);
    const [ranked, rest] = screen.getAllByRole("list") as [HTMLElement, HTMLElement];
    expect(ranked).toHaveAccessibleName("Your top 2 0 of 2");
    expect(rest).toHaveAccessibleName("Not ranked");
    expect(button(/^Range/)).toHaveAccessibleDescription("Add to your ranking");
    await userEvent.click(button(/^Range/));
    expect(labelsIn(ranked)).toEqual(["Range"]);
    // On to the next choice.
    expect(button("Space")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange.mock.lastCall).toEqual([["range", "space"]]);
    expect(labelsIn(rest)).toEqual(["Price", "Looks"]);
    expect(place("Space")).toHaveFocus();
    // It is full: another one is refused, with the reason.
    expect(container).toHaveTextContent("Take one out to choose another.");
    await userEvent.click(button("Price"));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    await expectNoA11yViolations(container);

    await userEvent.click(button("Take Range out"));
    expect(labelsIn(ranked)).toEqual(["Space"]);
    expect(labelsIn(rest)).toEqual(["Price", "Range", "Looks"]);
    expect(button("Take Space out")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange.mock.lastCall).toEqual([[]]);
    expect(button("Space")).toHaveFocus();
    await spoken("Space, not ranked");
  });

  it("starts empty and ranks all of them without a limit", async () => {
    render(<Ranking startEmpty />);
    for (const label of ["Looks", "Price", "Range", "Space"])
      await userEvent.click(button(new RegExp(`^${label}`)));
    expect(order()).toEqual(["Looks", "Price", "Range", "Space"]);
    expect(screen.queryByRole("button", { description: "Add to your ranking" })).toBeNull();
  });

  it("follows its owner, who may refuse", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <Ranking controls="buttons" value={null} onValueChange={onValueChange} />,
    );
    await userEvent.click(button("Move Space up"));
    expect(onValueChange).toHaveBeenCalledWith(["price", "space", "range", "looks"]);
    expect(order()).toEqual(["Price", "Range", "Space", "Looks"]);
    rerender(<Ranking controls="buttons" value={["looks", "gone"]} />);
    expect(order()).toEqual(["Looks", "Price", "Range", "Space"]);
  });

  it("says nothing of a move that its owner refuses", async () => {
    vi.useFakeTimers();
    try {
      const { container, rerender } = render(<Ranking max={2} value={["price"]} />);
      const said = () =>
        [...container.querySelectorAll("[role=status]")]
          .map((region) => region.textContent)
          .join("");
      fireEvent.click(button(/^Range/));
      act(() => void vi.advanceTimersByTime(700));
      expect(said()).toBe("");
      // It is told once the owner has it, though that takes a while.
      rerender(<Ranking max={2} value={["price", "range"]} />);
      act(() => void vi.advanceTimersByTime(700));
      expect(said()).toBe("Range, place 2 of 2");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the focus where it is when an owner refuses a choice", async () => {
    render(<Ranking max={3} value={["price", "looks"]} />);
    await userEvent.click(button(/^Range/));
    expect(button(/^Range/)).toHaveFocus();
    await userEvent.click(button("Take Price out"));
    expect(button("Take Price out")).toHaveFocus();
  });

  it("says why nothing more can be chosen, and asks for no more than there are", () => {
    const { rerender } = render(<Ranking max={1} defaultValue={["price"]} />);
    expect(button(/^Range/)).toHaveAccessibleDescription("Take one out to choose another.");
    rerender(<Ranking max={9} />);
    expect(screen.getByText("Your top 4")).toBeVisible();
  });

  it("has nothing to press among the others when it is read-only", () => {
    render(<Ranking max={2} readOnly defaultValue={["price"]} />);
    expect(labelsIn(screen.getAllByRole("list")[1] as HTMLElement)).toEqual([
      "Range",
      "Space",
      "Looks",
    ]);
    expect(screen.queryAllByRole("button")).toEqual([]);
  });

  it("holds the form back until there is an answer, and sends the order", async () => {
    const onSubmit = vi.fn();
    render(
      <Form
        aria-label="Survey"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(new FormData(event.currentTarget).getAll("wishes"));
        }}
      >
        <Field name="wishes">
          <FieldLabel>What matters most?</FieldLabel>
          <RankingList items={items} required locale="en-US" />
          <FieldDescription>From first to last.</FieldDescription>
          <FieldError match="valueMissing">Put them in order, or keep this one.</FieldError>
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Start again</Button>
      </Form>,
    );
    const group = screen.getByRole("group", { name: "What matters most?" });
    expect(group).toHaveAccessibleDescription("From first to last.");
    await userEvent.click(button("Send"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("Put them in order, or keep this one.")).toBeVisible();
    expect(group).toHaveAttribute("data-invalid");
    await waitFor(() => expect(place("Price")).toHaveFocus());

    // Enter in the number moves, and doesn't send.
    await userEvent.keyboard("2{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByText("Put them in order, or keep this one.")).toBeNull(),
    );
    await userEvent.click(button("Send"));
    expect(onSubmit).toHaveBeenLastCalledWith(["range", "price", "space", "looks"]);

    await userEvent.click(button("Start again"));
    await waitFor(() => expect(order()).toEqual(["Price", "Range", "Space", "Looks"]));
    expect(button("Keep this order")).toBeVisible();
  });

  it("sends a number that was just typed when the button is pressed", async () => {
    const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      return new FormData(event.currentTarget).getAll("wishes");
    });
    render(
      <form aria-label="Survey" onSubmit={onSubmit}>
        <Ranking name="wishes" />
        <button type="submit">Send</button>
      </form>,
    );
    await userEvent.click(place("Looks"));
    await userEvent.keyboard("1");
    await userEvent.click(button("Send"));
    expect(onSubmit.mock.results[0]?.value).toEqual(["looks", "price", "range", "space"]);
  });

  it("changes nothing when it is read-only or disabled", async () => {
    const { container, rerender } = render(
      <Ranking name="wishes" readOnly defaultValue={["looks", "price", "range", "space"]} />,
    );
    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(screen.queryAllByRole("textbox")).toEqual([]);
    expect(container.querySelectorAll("input[name=wishes]:enabled")).toHaveLength(4);
    await expectNoA11yViolations(container);
    rerender(<Ranking name="wishes" disabled max={2} />);
    for (const each of screen.getAllByRole("button")) expect(each).toBeDisabled();
    expect(container.querySelectorAll("input[name=wishes]:enabled")).toHaveLength(0);
  });

  it("takes words for another language, and no numbers", () => {
    render(
      <Ranking
        numbered={false}
        labels={{ keep: "So lassen", handle: (item) => `${item} bewegen` }}
      />,
    );
    expect(button("So lassen")).toBeVisible();
    expect(button("Price bewegen")).toBeVisible();
    expect(screen.queryAllByRole("textbox")).toEqual([]);
  });

  it("copes with nothing and with one", () => {
    const { rerender } = render(<Ranking items={[]} />);
    expect(screen.queryAllByRole("button")).toEqual([]);
    rerender(<Ranking items={items.slice(0, 1)} />);
    expect(button("Move Price, place 1 of 1")).toBeDisabled();
  });

  it("is whole on a server", () => {
    const html = renderToString(
      <DirectionProvider direction="rtl">
        <Ranking max={3} defaultValue={["space"]} />
      </DirectionProvider>,
    );
    expect(html).toContain("Your top 3");
    expect(html).toContain("Space");
  });

  it("works with state of the page's own", async () => {
    render(<Page />);
    await userEvent.dblClick(button("Move Price down"));
    expect(within(document.body).getByText("range,space,price,looks")).toBeVisible();
  });
});
