import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Form } from "./form.js";
import {
  ReturnsPicker,
  ReturnsPickerItem,
  type ReturnsPickerProduct,
  type ReturnsPickerProps,
  ReturnsPickerReason,
  type ReturnsPickerReasonOption,
  ReturnsPickerSummary,
  type ReturnsPickerValue,
} from "./returns-picker.js";

const items: readonly ReturnsPickerProduct[] = [
  { id: "socks", name: "Wool socks", quantity: 3, returnable: 2, price: "12.00" },
  {
    id: "shirt",
    name: "Linen shirt",
    quantity: 1,
    price: "49.00",
    options: [{ label: "Size", value: "M" }],
    until: "2027-01-14",
  },
  {
    id: "card",
    name: "Gift card",
    quantity: 1,
    blocked: "Gift cards can't be returned",
    until: "2026-12-01",
  },
];

const reasons: readonly ReturnsPickerReasonOption[] = [
  { value: "size", label: "It doesn't fit" },
  { value: "broken", label: "It is broken", note: "required", photo: "required" },
  { value: "other", label: "Something else", note: "optional" },
];

const box = (name: string) => screen.getByRole("checkbox", { name: new RegExp(`^${name}`) });
const details = (name: string) => screen.getByRole("group", { name });
const photo = (name = "dent.png") => new File(["x"], name, { type: "image/png" });

function draw(props: Partial<Omit<ReturnsPickerProps, "ref">> = {}) {
  const onValueChange = vi.fn();
  render(
    <ReturnsPicker
      items={items}
      reasons={reasons}
      currency="EUR"
      locale="en-GB"
      onValueChange={onValueChange}
      {...props}
    />,
  );
  return { last: () => onValueChange.mock.lastCall?.[0] as ReturnsPickerValue };
}

async function choose(name: string, reason: string) {
  await userEvent.click(within(details(name)).getByRole("combobox", { name: /^Reason/ }));
  await userEvent.click(await screen.findByRole("option", { name: reason }));
  // The list goes before another one opens.
  await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
}

function Owner({ onSend }: { onSend: (data: FormData) => void }) {
  return (
    <Form
      aria-label="Return"
      onSubmit={(event) => {
        event.preventDefault();
        onSend(new FormData(event.currentTarget));
      }}
    >
      <ReturnsPicker
        items={items}
        reasons={reasons}
        reasonRequired
        required
        currency="EUR"
        locale="en-GB"
        name="returns"
        outcomes={[
          { value: "money", label: "Money back", detail: "To your card" },
          { value: "credit", label: "Shop credit" },
        ]}
      />
      <button type="submit">Send</button>
      <button type="reset">Start again</button>
    </Form>
  );
}

function Refund({ total, busy }: { total?: string; busy?: boolean }) {
  return (
    <ReturnsPicker
      items={items}
      currency="EUR"
      locale="en-GB"
      defaultValue={[{ id: "shirt", quantity: 1 }]}
    >
      <ReturnsPickerSummary
        total={total}
        busy={busy}
        rows={[
          { label: "Linen shirt", value: "49.00" },
          { label: "Return postage", value: "-4.90" },
        ]}
      />
    </ReturnsPicker>
  );
}

function Kept() {
  const [value, setValue] = useState<ReturnsPickerValue>([{ id: "socks", quantity: 9 }]);
  return (
    <>
      <ReturnsPicker
        items={items}
        reasons={reasons}
        currency="EUR"
        locale="en-GB"
        value={value}
        onValueChange={setValue}
      />
      <output>{JSON.stringify(value)}</output>
    </>
  );
}

beforeEach(() => {
  // jsdom's files have no address.
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:picture");
  vi.spyOn(URL, "revokeObjectURL").mockReturnValue();
});
afterEach(() => vi.restoreAllMocks());

describe("ReturnsPicker", () => {
  it("gives each tick an id of its own", () => {
    draw();
    const ids = Array.from(document.querySelectorAll("[id]"), ({ id }) => id);
    expect(ids.filter((id, at) => ids.indexOf(id) !== at)).toEqual([]);
  });

  it("never offers more than can go back", async () => {
    const { last } = draw();
    expect(box("Wool socks")).toHaveAccessibleName("Wool socks 3 bought");
    expect(box("Wool socks")).toHaveAccessibleDescription("1 already returned");
    await userEvent.click(box("Wool socks"));
    expect(last()).toEqual([{ id: "socks", quantity: 2 }]);
    await userEvent.click(screen.getByRole("button", { name: /^Increase/ }));
    expect(last()).toEqual([{ id: "socks", quantity: 2 }]);
    expect(within(details("Wool socks")).getAllByText("Only 2 can go back")).not.toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: /^Decrease/ }));
    expect(last()).toEqual([{ id: "socks", quantity: 1 }]);
  });

  it("asks for no quantity of a single thing", async () => {
    const { last } = draw();
    await userEvent.click(box("Linen shirt"));
    expect(box("Linen shirt")).toHaveAccessibleName("Linen shirt Size M");
    expect(screen.queryByRole("button", { name: /^Increase/ })).toBeNull();
    expect(last()).toEqual([{ id: "shirt", quantity: 1 }]);
  });

  it("keeps what was entered when a row is unticked and ticked again", async () => {
    const { last } = draw();
    await userEvent.click(box("Wool socks"));
    await userEvent.click(screen.getByRole("button", { name: /^Decrease/ }));
    await choose("Wool socks", "It doesn't fit");
    await userEvent.click(box("Wool socks"));
    expect(last()).toEqual([]);
    await userEvent.click(box("Wool socks"));
    expect(last()).toEqual([{ id: "socks", quantity: 1, reason: "size" }]);
  });

  it("keeps a note for the reason that asks for it, and hands it over only with that one", async () => {
    const { last } = draw();
    await userEvent.click(box("Linen shirt"));
    await choose("Linen shirt", "Something else");
    await userEvent.type(screen.getByRole("textbox", { name: /^Tell us more/ }), "Too thin");
    expect(last()).toEqual([{ id: "shirt", quantity: 1, reason: "other", note: "Too thin" }]);
    await choose("Linen shirt", "It doesn't fit");
    expect(last()).toEqual([{ id: "shirt", quantity: 1, reason: "size" }]);
    await choose("Linen shirt", "Something else");
    expect(last()?.[0]?.note).toBe("Too thin");
  });

  it("lets an optional reason be taken back", async () => {
    const { last } = draw();
    await userEvent.click(box("Linen shirt"));
    await choose("Linen shirt", "It doesn't fit");
    await choose("Linen shirt", "Rather not say");
    expect(last()).toEqual([{ id: "shirt", quantity: 1 }]);
    expect(screen.getByRole("combobox")).toHaveTextContent("Choose a reason");
  });

  it("returns all but what is blocked, and shows a mixed state in between", async () => {
    const { last } = draw();
    const all = box("Return all");
    expect(all).toHaveAccessibleDescription("0 of 3 chosen");
    await userEvent.click(box("Linen shirt"));
    expect(all).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(all);
    expect(last()).toEqual([
      { id: "socks", quantity: 2 },
      { id: "shirt", quantity: 1 },
    ]);
    expect(all).toHaveAttribute("aria-checked", "true");
    // One pair fewer isn't all any more.
    await userEvent.click(screen.getByRole("button", { name: /^Decrease/ }));
    expect(all).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(all);
    await userEvent.click(all);
    expect(last()).toEqual([]);
  });

  it("asks for a picture only with the reason that needs one", async () => {
    const { last } = draw();
    await userEvent.click(box("Linen shirt"));
    await choose("Linen shirt", "It doesn't fit");
    expect(screen.queryByLabelText(/^Pictures/)).toBeNull();
    await choose("Linen shirt", "It is broken");
    const [dent, scratch] = [photo(), photo("scratch.png")];
    await userEvent.upload(screen.getByLabelText(/^Pictures/), dent);
    await userEvent.upload(screen.getByLabelText(/^Pictures/), [dent, scratch]);
    expect(last()?.[0]?.photos).toEqual([dent, scratch]);
    await userEvent.click(screen.getByRole("button", { name: "Remove dent.png" }));
    expect(last()?.[0]?.photos).toEqual([scratch]);
    expect(screen.getByLabelText(/^Pictures/)).toHaveFocus();
  });

  it("takes only pictures, also from a hand that drops them", async () => {
    const { last } = draw({ defaultValue: [{ id: "shirt", quantity: 1, reason: "broken" }] });
    const text = new File(["x"], "notes.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText(/^Pictures/), { target: { files: [text, photo()] } });
    expect(last()?.[0]?.photos?.map((file) => file.name)).toEqual(["dent.png"]);
  });

  it("says why something can't go back", () => {
    draw({ items: [...items, { id: "hat", name: "Hat", quantity: 2, returnable: 0 }] });
    expect(box("Gift card")).toHaveAttribute("aria-disabled", "true");
    expect(box("Gift card")).toHaveAccessibleDescription(
      "Gift cards can't be returned Was possible until 1 December",
    );
    expect(box("Hat")).toHaveAccessibleDescription("Already returned");
    expect(box("Linen shirt")).toHaveAccessibleDescription("Return until 14 January");
  });

  it("says so when nothing can go back", () => {
    const { rerender } = render(
      <ReturnsPicker items={items.slice(2)} outcomes={[{ value: "a", label: "Money back" }]} />,
    );
    expect(screen.getByText("Nothing in this order can go back.")).toBeInTheDocument();
    expect(box("Gift card")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).toBeNull();
    rerender(<ReturnsPicker items={[]} />);
    expect(screen.getByText("Nothing in this order can go back.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("goes by the value of its owner, and never above what is left", async () => {
    render(<Kept />);
    expect(screen.getByRole("textbox", { name: "Quantity, Wool socks" })).toHaveValue("2");
    await userEvent.click(box("Linen shirt"));
    expect(document.querySelector("output")).toHaveTextContent(
      '[{"id":"socks","quantity":2},{"id":"shirt","quantity":1}]',
    );
  });

  it("puts what you want in a row", async () => {
    draw({
      renderItem: (item) => (
        <ReturnsPickerItem item={item} className="mine">
          <ReturnsPickerReason />
          <p>Another size for {item.name}</p>
        </ReturnsPickerItem>
      ),
    });
    await userEvent.click(box("Linen shirt"));
    expect(within(details("Linen shirt")).getByText("Another size for Linen shirt")).toBeVisible();
    expect(screen.getAllByRole("listitem")[0]).toHaveClass("mine");
  });

  it("asks for nothing where there are no reasons", async () => {
    draw({ reasons: [] });
    await userEvent.click(box("Linen shirt"));
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("can't be changed while disabled", () => {
    draw({ disabled: true, name: "returns", defaultValue: [{ id: "socks", quantity: 2 }] });
    for (const each of screen.getAllByRole("checkbox")) {
      expect(each).toHaveAttribute("aria-disabled", "true");
    }
    expect(document.querySelector('input[name="returns[0].id"]')).toBeNull();
  });

  it("is finished on the server", () => {
    const html = renderToString(
      <ReturnsPicker
        items={items}
        reasons={reasons}
        currency="EUR"
        locale="en-GB"
        defaultValue={[{ id: "socks", quantity: 2 }]}
      />,
    );
    expect(html).toContain("Return until 14 January");
    expect(html).toContain("Choose a reason");
  });

  it("has no accessibility violations", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ReturnsPicker
        ref={ref}
        items={items}
        reasons={reasons}
        currency="EUR"
        outcomes={[{ value: "money", label: "Money back", detail: "To your card" }]}
        defaultValue={[{ id: "socks", quantity: 2, reason: "broken" }]}
      >
        <ReturnsPickerSummary total="24.00" />
      </ReturnsPicker>,
    );
    expect(ref.current).toHaveAttribute("data-slot", "returns-picker");
    await expectNoA11yViolations(container);
  });

  it("gives each control an id of its own", () => {
    draw({
      outcomes: [
        { value: "money", label: "Money back" },
        { value: "credit", label: "A voucher" },
      ],
      defaultValue: [
        { id: "socks", quantity: 2, reason: "broken" },
        { id: "shirt", quantity: 1 },
      ],
    });
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});

describe("ReturnsPicker in a form", () => {
  it("asks for what is missing, one after the other, and then sends it", async () => {
    const onSend = vi.fn();
    render(<Owner onSend={onSend} />);
    const send = screen.getByRole("button", { name: "Send" });
    await userEvent.click(send);
    await waitFor(() => expect(box("Return all")).toHaveFocus());
    expect(screen.getByText("Tick what you want to send back.")).toBeInTheDocument();
    await userEvent.click(box("Linen shirt"));
    expect(screen.queryByText("Tick what you want to send back.")).toBeNull();

    await userEvent.click(send);
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
    expect(screen.getByText("Choose a reason.")).toBeInTheDocument();
    await choose("Linen shirt", "It is broken");
    await userEvent.click(send);
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveFocus());
    expect(screen.getByText("Add a picture.")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox"), "A button is off");
    await userEvent.upload(screen.getByLabelText(/^Pictures/), photo());
    await userEvent.click(send);
    await waitFor(() => expect(screen.getByRole("radio", { name: "Money back" })).toHaveFocus());
    await userEvent.click(screen.getByRole("radio", { name: "Money back" }));
    await userEvent.click(send);

    const data = onSend.mock.lastCall?.[0] as FormData;
    expect([...data.keys()]).toEqual([
      "returns[0].id",
      "returns[0].quantity",
      "returns[0].reason",
      "returns[0].note",
      "returns[0].photos",
      "outcome",
    ]);
    expect(data.get("returns[0].id")).toBe("shirt");
    expect(data.get("returns[0].reason")).toBe("broken");
    expect(data.get("outcome")).toBe("money");
  });

  it("starts again with the form, and forgets what was entered", async () => {
    render(<Owner onSend={vi.fn()} />);
    await userEvent.click(box("Linen shirt"));
    await choose("Linen shirt", "It doesn't fit");
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(box("Linen shirt")).toHaveAttribute("aria-checked", "false"));
    await userEvent.click(box("Linen shirt"));
    expect(screen.getByRole("combobox")).toHaveTextContent("Choose a reason");
  });

  it("shows what a server says at the row", () => {
    render(
      <Form aria-label="Return" errors={{ "returns[0].reason": "Not for this one" }}>
        <ReturnsPicker
          items={items}
          reasons={reasons}
          currency="EUR"
          name="returns"
          defaultValue={[{ id: "shirt", quantity: 1, reason: "size" }]}
        />
      </Form>,
    );
    expect(within(details("Linen shirt")).getByText("Not for this one")).toBeInTheDocument();
  });
});

describe("ReturnsPickerSummary", () => {
  it("keeps the old refund while a new one is worked out, and says the new one", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Refund total="44.10" />);
    const summary = screen.getByRole("region", { name: "Your refund" });
    expect(summary).toHaveTextContent("Return postage-€4.90");
    rerender(<Refund total="44.10" busy />);
    expect(summary).toHaveAttribute("aria-busy", "true");
    expect(summary).toHaveTextContent("€44.10");
    rerender(<Refund total="40.00" />);
    expect(summary).not.toHaveAttribute("aria-busy");
    act(() => vi.advanceTimersByTime(700));
    expect(screen.getAllByRole("status").map((each) => each.textContent)).toContain(
      "Your refund is now €40.00",
    );
    vi.useRealTimers();
  });

  it("says that the first one is being worked out", () => {
    render(<Refund busy />);
    expect(screen.getByRole("region")).toHaveTextContent("RefundBeing worked out");
  });

  it("says what to do while nothing is ticked", async () => {
    render(<Refund total="44.10" />);
    await userEvent.click(box("Linen shirt"));
    const summary = screen.getByRole("region");
    expect(summary).toHaveTextContent("Tick what you send back, and your refund shows here.");
    expect(summary).not.toHaveTextContent("€44.10");
  });
});
