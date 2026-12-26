import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  BundlePicker,
  BundlePickerItem,
  type BundlePickerItemProps,
  type BundlePickerProps,
  BundlePickerTotal,
  type BundlePickerTotalProps,
} from "./bundle-picker.js";

const all = ["camera", "card", "bag"];

function Bundle({
  total,
  bag,
  ...props
}: BundlePickerProps & {
  total?: BundlePickerTotalProps;
  bag?: Partial<BundlePickerItemProps>;
}) {
  return (
    <BundlePicker currency="EUR" locale="en-IE" {...props}>
      <BundlePickerItem value="camera" name="Compact camera" price="389.00" required />
      <BundlePickerItem value="card" name="Memory card" price="24.00" />
      <BundlePickerItem value="bag" name="Shoulder bag" price="36.00" {...bag} />
      <BundlePickerTotal {...total} />
    </BundlePicker>
  );
}

const Wrapped = () => <BundlePickerItem value="b" name="B" price="2.00" />;

/** The bag needs a size. */
function Shop({ onAdd }: { onAdd: () => void }) {
  const [size, setSize] = useState("");
  return (
    <Bundle
      defaultValue={all}
      total={{ onAdd }}
      bag={{
        missing: size === "" && "Choose a size",
        children: (
          <select aria-label="Size" value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="">Size</option>
            <option value="s">Small</option>
          </select>
        ),
      }}
    />
  );
}

const box = (name: RegExp) => screen.getByRole("checkbox", { name });
const total = () => document.querySelector("[data-slot=bundle-picker-total]") as HTMLElement;

describe("BundlePicker", () => {
  it("takes nothing unasked but the product of the page", () => {
    render(<Bundle />);
    expect(screen.getByRole("group", { name: "Often bought together" })).toBeVisible();
    expect(box(/Compact camera €389/)).toBeChecked();
    expect(box(/Memory card/)).not.toBeChecked();
    expect(total()).toHaveTextContent("Total€389.00");
  });

  it("follows each press with the total, exactly", async () => {
    const onValueChange = vi.fn();
    render(<Bundle onValueChange={onValueChange} />);
    await userEvent.click(box(/Shoulder bag/));
    await userEvent.click(screen.getByText("Memory card"));
    // In the order of the items, not of the presses.
    expect(onValueChange).toHaveBeenLastCalledWith(all, { event: expect.any(Event) });
    expect(total()).toHaveTextContent("Total for 3€449.00");
    await userEvent.click(box(/Shoulder bag/));
    expect(total()).toHaveTextContent("Total for 2€413.00");
  });

  it("sums 0.10 and 0.20 to 0.30", () => {
    render(
      <BundlePicker currency="EUR" locale="en-IE" defaultValue={["a", "b"]}>
        <BundlePickerItem value="a" name="A" price={0.1} />
        <BundlePickerItem value="b" name="B" price={0.2} />
        <BundlePickerTotal />
      </BundlePicker>,
    );
    expect(total()).toHaveTextContent("€0.30");
  });

  it("can't leave out what is required, and says why", async () => {
    const onValueChange = vi.fn();
    render(<Bundle value={[]} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByText("Compact camera"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box(/Compact camera/)).toBeChecked();
    expect(box(/Compact camera/)).toHaveAccessibleDescription("This product");
  });

  it("leaves what is sold out out by itself, with the reason", () => {
    render(<Bundle defaultValue={all} bag={{ disabled: true, reason: "Sold out" }} />);
    expect(box(/Shoulder bag/)).not.toBeChecked();
    expect(box(/Shoulder bag/)).toHaveAttribute("aria-disabled", "true");
    expect(box(/Shoulder bag/)).toHaveAccessibleDescription("Sold out");
    expect(total()).toHaveTextContent("Total for 2€413.00");
  });

  it("leaves a value to its owner", async () => {
    const onValueChange = vi.fn();
    render(<Bundle value={["card"]} onValueChange={onValueChange} />);
    await userEvent.click(box(/Shoulder bag/));
    expect(onValueChange).toHaveBeenCalledWith(all, expect.anything());
    expect(box(/Shoulder bag/)).not.toBeChecked();
    // What was refused isn't built upon.
    await userEvent.click(box(/Memory card/));
    expect(onValueChange).toHaveBeenLastCalledWith(["camera"], expect.anything());
  });

  it("draws nothing for one item, and comes with the second", () => {
    const { rerender } = render(
      <BundlePicker currency="EUR">
        <BundlePickerItem value="a" name="A" price="1" />
      </BundlePicker>,
    );
    expect(screen.queryByRole("group")).toBeNull();
    rerender(
      <BundlePicker currency="EUR">
        <BundlePickerItem value="a" name="A" price="1" />
        <BundlePickerItem value="b" name="B" price="1" />
      </BundlePicker>,
    );
    expect(screen.getByRole("group")).toBeVisible();
  });

  it("knows items in components of their own once they are there", () => {
    render(
      <BundlePicker currency="EUR" locale="en-IE" defaultValue={["a", "b"]}>
        <BundlePickerItem value="a" name="A" price="1.00" />
        <Wrapped />
        <BundlePickerTotal />
      </BundlePicker>,
    );
    expect(total()).toHaveTextContent("Total for 2€3.00");
  });

  it("has the right sum in the server's page", () => {
    const html = renderToString(<Bundle defaultValue={all} />);
    expect(html).toContain("€449.00");
  });

  it("goes back to its start with the form, and sends the ids", async () => {
    render(
      <form data-testid="form">
        <Bundle name="bundle" defaultValue={["card"]} />
        <button type="reset">Reset</button>
      </form>,
    );
    const ids = () => new FormData(screen.getByTestId<HTMLFormElement>("form")).getAll("bundle");
    await userEvent.click(box(/Shoulder bag/));
    expect(ids()).toEqual(all);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(ids()).toEqual(["camera", "card"]));
  });

  it("opens the page of an item without ticking its box", () => {
    const onValueChange = vi.fn();
    render(<Bundle bag={{ href: "#bag" }} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("link", { name: "Shoulder bag" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("BundlePickerTotal", () => {
  it("shows the price of the set with what it saves", () => {
    render(<Bundle defaultValue={all} total={{ total: "419.00" }} />);
    expect(total()).toHaveTextContent("€419.00");
    expect(within(total()).getByText("Was €449.00")).toBeInTheDocument();
    expect(total()).toHaveTextContent("Save €30.00");
  });

  it("drops the price of the set below two, and says so", async () => {
    render(<Bundle defaultValue={["card"]} total={{ total: "399.00" }} />);
    expect(total()).toHaveTextContent("Save €14.00");
    await userEvent.click(box(/Memory card/));
    expect(total()).toHaveTextContent("€389.00");
    expect(total()).not.toHaveTextContent("Save");
    expect(total()).toHaveTextContent("The set price starts at 2 items");
  });

  it("asks for more than two when the set does", () => {
    render(<Bundle defaultValue={["card"]} total={{ total: "419.00", minItems: 3 }} />);
    expect(total()).toHaveTextContent("€413.00");
    expect(total()).toHaveTextContent("The set price starts at 3 items");
  });

  it("keeps the last price while the new one is on its way", () => {
    const { rerender } = render(<Bundle value={all} total={{ total: "419.00" }} />);
    rerender(<Bundle value={["card"]} total={{ total: null, pending: true }} />);
    expect(total()).toHaveTextContent("€419.00");
    expect(total().querySelector("[aria-busy=true]")).not.toBeNull();
    rerender(<Bundle value={["card"]} total={{ total: "399.00" }} />);
    expect(total()).toHaveTextContent("€399.00");
  });

  it("reads the new total out after a press, and not before", async () => {
    render(<Bundle />);
    const said = () => document.querySelector("[data-slot=announcer]");
    expect(said()).toBeEmptyDOMElement();
    await userEvent.click(box(/Memory card/));
    await waitFor(() => expect(said()).toHaveTextContent("2 items, €413.00"), { timeout: 2000 });
  });

  it("adds what is taken, and counts it on the button", async () => {
    const onAdd = vi.fn(() => Promise.resolve());
    render(<Bundle defaultValue={["bag"]} total={{ onAdd }} />);
    await userEvent.click(screen.getByRole("button", { name: "Add 2 to cart" }));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(["camera", "bag"]);
    expect(await screen.findByText("Added")).toBeInTheDocument();
  });

  it("leads to a missing size in place of adding", async () => {
    const onAdd = vi.fn();
    render(<Shop onAdd={onAdd} />);
    expect(screen.queryByText("Choose a size")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Choose options" }));
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByRole("combobox", { name: "Size" })).toHaveFocus();
    expect(box(/Shoulder bag/)).toHaveAccessibleDescription(/Choose a size/);
    await userEvent.selectOptions(screen.getByRole("combobox"), "s");
    expect(box(/Shoulder bag/)).toHaveAccessibleDescription("");
    await userEvent.click(screen.getByRole("button", { name: "Add 3 to cart" }));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(all);
  });

  it("asks for no size of what is left out", () => {
    render(<Bundle defaultValue={["card"]} total={{ onAdd: vi.fn() }} bag={{ missing: true }} />);
    expect(screen.getByRole("button", { name: "Add 2 to cart" })).toBeEnabled();
  });

  it("takes a button of your own", () => {
    render(<Bundle total={{ children: <button type="button">Buy the set</button> }} />);
    expect(screen.getByRole("button", { name: "Buy the set" })).toBeVisible();
  });
});
