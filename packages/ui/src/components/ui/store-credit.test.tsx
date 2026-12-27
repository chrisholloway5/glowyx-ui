import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  StoreCredit,
  type StoreCreditBalance,
  StoreCreditCode,
  type StoreCreditProps,
  StoreCreditSource,
  type StoreCreditValue,
} from "./store-credit.js";

const card: StoreCreditBalance = {
  id: "card",
  label: "Gift card",
  kind: "gift-card",
  balance: "50.00",
  last4: "4242",
};
const credit: StoreCreditBalance = { id: "credit", label: "Store credit", balance: "20.00" };
const soon: StoreCreditBalance = {
  id: "soon",
  label: "Welcome credit",
  balance: "10.00",
  expires: "2027-03-01",
};

const Credit = (props: Partial<StoreCreditProps>) => (
  <StoreCredit currency="EUR" locale="en-US" timeZone="UTC" due="37.90" {...props} />
);
const draw = (props: Partial<StoreCreditProps>) => render(<Credit {...props} />);

const box = (name: string | RegExp) => screen.getByRole("checkbox", { name });
const plain = (text: string | null | undefined) => text?.replace(/\s+/g, " ").trim();
const leftToPay = () => plain(document.querySelector("[data-slot=store-credit-left]")?.textContent);
/** What a card says below its name. */
const says = (name: string | RegExp) =>
  plain(
    box(name)
      .closest("[data-slot=choice-card]")
      ?.querySelector("[data-slot=choice-card-description]")?.textContent,
  );

function Removable() {
  const [sources, setSources] = useState([
    { ...card, removable: true },
    { ...card, id: "other", last4: "1111", removable: true },
    credit,
  ]);
  return (
    <Credit
      sources={sources}
      onRemove={(id) => setSources((all) => all.filter((source) => source.id !== id))}
    >
      <StoreCreditCode onAdd={() => {}} />
    </Credit>
  );
}

function WithCode({
  onAdd,
  withPin,
}: {
  onAdd: (code: string, pin: string) => unknown;
  withPin?: boolean;
}) {
  const [sources, setSources] = useState<StoreCreditBalance[]>([credit]);
  const [value, setValue] = useState<StoreCreditValue>({});
  return (
    <Credit sources={sources} value={value} onValueChange={setValue}>
      <StoreCreditCode
        withPin={withPin}
        onAdd={async (code, pin) => {
          const answer = await onAdd(code, pin);
          if (answer) return answer;
          setSources((all) => [...all, card]);
        }}
      />
    </Credit>
  );
}

// A source runs out by the reader's clock.
beforeAll(() => vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-02-15T12:00:00Z") }));
afterAll(() => {
  vi.useRealTimers();
});

describe("StoreCredit", () => {
  it("uses as much as is due, never more, and says what stays", async () => {
    const onValueChange = vi.fn();
    draw({ sources: [card], onValueChange });
    expect(leftToPay()).toBe("Left to pay €37.90");
    expect(says("Gift card ending in 4242")).toBe("€50.00");
    await userEvent.click(box("Gift card ending in 4242"));
    expect(onValueChange.mock.calls).toEqual([[{ card: "37.90" }]]);
    expect(says("Gift card ending in 4242")).toBe("€12.10 of €50.00 stay on it");
    expect(leftToPay()).toBe("Nothing left to pay");
    await userEvent.click(box("Gift card ending in 4242"));
    expect(onValueChange).toHaveBeenLastCalledWith({});
    expect(leftToPay()).toBe("Left to pay €37.90");
  });

  it("uses the one that runs out first before the others", async () => {
    const onValueChange = vi.fn();
    draw({ sources: [credit, card, soon], onValueChange, due: "35.00" });
    await userEvent.click(box("Store credit"));
    await userEvent.click(box(/4242/));
    expect(onValueChange).toHaveBeenLastCalledWith({ credit: "20.00", card: "15.00" });
    await userEvent.click(box("Welcome credit"));
    expect(onValueChange).toHaveBeenLastCalledWith({
      soon: "10.00",
      credit: "20.00",
      card: "5.00",
    });
    expect(says("Welcome credit")).toBe("All of its €10.00 is used · until Mar 1, 2027");
  });

  it("is exact where floating numbers aren't", async () => {
    draw({
      due: 0.3,
      sources: [
        { id: "a", label: "One", balance: 0.1 },
        { id: "b", label: "Two", balance: 0.2 },
      ],
    });
    await userEvent.click(box("One"));
    expect(leftToPay()).toBe("Left to pay €0.20");
    await userEvent.click(box("Two"));
    expect(leftToPay()).toBe("Nothing left to pay");
  });

  it("follows a cart that gets cheaper and dearer, and says so once each time", async () => {
    const onValueChange = vi.fn();
    const props = { sources: [card], defaultValue: { card: "37.90" }, onValueChange };
    const { rerender } = render(<Credit {...props} />, { wrapper: StrictMode });
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(<Credit {...props} due="30.00" />);
    expect(onValueChange.mock.calls).toEqual([[{ card: "30.00" }]]);
    // It was to pay all, so it does again.
    rerender(<Credit {...props} due="45.00" />);
    expect(onValueChange.mock.calls.slice(1)).toEqual([[{ card: "45.00" }]]);
    rerender(<Credit {...props} due="80.00" />);
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "50.00" });
    expect(leftToPay()).toBe("Left to pay €30.00");
  });

  it("keeps a chosen part, and brings it back as far as it was chosen", async () => {
    const onValueChange = vi.fn();
    const props = { sources: [card], partial: true, onValueChange };
    const { rerender } = draw(props);
    await userEvent.click(box(/4242/));
    const field = screen.getByRole("textbox", { name: "Amount to use Gift card ending in 4242" });
    expect(field).toHaveValue("37.90");
    expect(field).toHaveAccessibleDescription(/Up to €37.90$/);
    await userEvent.clear(field);
    await userEvent.type(field, "20");
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "20.00" });
    expect(leftToPay()).toBe("Left to pay €17.90");
    await userEvent.tab();
    rerender(<Credit {...props} due="15.00" />);
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "15.00" });
    rerender(<Credit {...props} due="60.00" />);
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "20.00" });
    expect(leftToPay()).toBe("Left to pay €40.00");
  });

  it("cuts an amount that is too large, and takes an empty field for no part at all", async () => {
    const onValueChange = vi.fn();
    draw({ sources: [card], partial: true, onValueChange, defaultValue: { card: "5.00" } });
    const field = screen.getByRole("textbox", { name: /^Amount to use/ });
    expect(field).toHaveValue("5.00");
    await userEvent.clear(field);
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "0.00" });
    await userEvent.type(field, "99");
    expect(field).toHaveValue("99");
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "37.90" });
    await userEvent.tab();
    expect(field).toHaveValue("37.90");
    await userEvent.clear(field);
    await userEvent.tab();
    expect(field).toHaveValue("37.90");
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "37.90" });
  });

  it("doesn't send the form with Enter in an amount", async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Credit sources={[card]} partial defaultValue={{ card: "5.00" }} />
        <button type="submit">Pay</button>
      </form>,
    );
    await userEvent.type(screen.getByRole("textbox"), "{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("goes by the value it is given", async () => {
    const onValueChange = vi.fn();
    const { rerender } = draw({ sources: [card, credit], value: {}, onValueChange });
    await userEvent.click(box(/4242/));
    expect(onValueChange.mock.calls).toEqual([[{ card: "37.90" }]]);
    expect(box(/4242/)).not.toBeChecked();
    rerender(<Credit sources={[card, credit]} value={{ credit: "5" }} />);
    expect(box("Store credit")).toBeChecked();
    expect(leftToPay()).toBe("Left to pay €32.90");
  });

  it("says once that a value is more than is due, also to one who doesn't listen", () => {
    const onValueChange = vi.fn();
    const props = { sources: [card], value: { card: "50.00" }, onValueChange };
    const { rerender } = draw(props);
    expect(onValueChange.mock.calls).toEqual([[{ card: "37.90" }]]);
    rerender(<Credit {...props} />);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(leftToPay()).toBe("Nothing left to pay");
  });

  it("shows what can't be used, and why", () => {
    draw({
      sources: [
        { ...credit, id: "usd", label: "Credit from New York", currency: "USD" },
        { ...soon, expires: "2027-02-14", label: "Old credit" },
        { ...soon, id: "today", expires: "2027-02-15", label: "Last day" },
        { ...card, balance: 0 },
      ],
    });
    expect(box("Credit from New York")).toHaveAttribute("data-disabled");
    expect(says("Credit from New York")).toBe("$20.00 · Only for orders in USD");
    expect(box("Old credit")).toHaveAttribute("data-disabled");
    expect(says("Old credit")).toBe("€10.00 · Ran out on Feb 14, 2027");
    expect(box("Last day")).not.toHaveAttribute("data-disabled");
    expect(says(/4242/)).toBe("Nothing left on it");
  });

  it("shows points with what they are worth", () => {
    draw({
      sources: [{ id: "points", label: "Points", kind: "points", points: 1250, balance: "12.50" }],
    });
    expect(says("Points")).toBe("1,250 points, €12.50");
    expect(box("Points")).toHaveAccessibleDescription("1,250 points, €12.50");
  });

  it("keeps one ticked that the others leave nothing to", async () => {
    const onValueChange = vi.fn();
    draw({ sources: [card, credit], onValueChange });
    await userEvent.click(box(/4242/));
    await userEvent.click(box("Store credit"));
    expect(onValueChange).toHaveBeenLastCalledWith({ card: "37.90", credit: "0.00" });
    expect(box("Store credit")).toBeChecked();
    expect(says("Store credit")).toBe("Not needed, the others pay it all");
  });

  it("sends what is used of each, and starts again with the form", async () => {
    render(
      <form data-testid="form">
        <Credit sources={[card, credit]} name="credit" defaultValue={{ credit: "20.00" }} />
        <button type="reset">Reset</button>
      </form>,
    );
    const data = () => [...new FormData(screen.getByTestId<HTMLFormElement>("form"))];
    expect(data()).toEqual([["credit[credit]", "20.00"]]);
    await userEvent.click(box(/4242/));
    expect(data()).toEqual([["credit[card]", "37.90"]]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(data()).toEqual([["credit[credit]", "20.00"]]));
    expect(box(/4242/)).not.toBeChecked();
  });

  it("keeps the value while the sources load or fail", async () => {
    const onValueChange = vi.fn();
    const onRetry = vi.fn();
    const props = { value: { card: "10.00" }, onValueChange, onRetry };
    const { rerender, container } = draw({ ...props, status: "loading" });
    expect(screen.getByRole("group", { name: "Use credit" })).toHaveAttribute("aria-busy", "true");
    expect(container).toHaveTextContent("Your credit is loading");
    rerender(<Credit {...props} status="error" />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<Credit {...props} sources={[card]} />);
    expect(box(/4242/)).toBeChecked();
    expect(leftToPay()).toBe("Left to pay €27.90");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("draws nothing without sources and without a way to add one", () => {
    const { container, rerender } = draw({});
    expect(container).toBeEmptyDOMElement();
    rerender(
      <Credit>
        <StoreCreditCode onAdd={() => {}} />
      </Credit>,
    );
    expect(screen.getByRole("button", { name: "Add a gift card" })).toBeVisible();
  });

  it("puts a source where one is placed, and the others above", () => {
    draw({
      sources: [card, credit, soon],
      children: (
        <section aria-label="Mine">
          <StoreCreditSource value="card" partial />
          <StoreCreditSource value="gone" />
        </section>
      ),
      defaultValue: { card: "5", credit: "5" },
    });
    expect(within(screen.getByRole("region", { name: "Mine" })).getAllByRole("checkbox")).toEqual([
      box(/4242/),
    ]);
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
  });

  it("gives the focus to the next one when a card is taken out", async () => {
    render(<Removable />);
    await userEvent.click(box(/1111/));
    await userEvent.click(screen.getByRole("button", { name: "Remove Gift card ending in 1111" }));
    expect(screen.queryByRole("checkbox", { name: /1111/ })).toBeNull();
    expect(box("Store credit")).toHaveFocus();
    expect(leftToPay()).toBe("Left to pay €37.90");
    expect(screen.queryByRole("button", { name: /Remove Store/ })).toBeNull();
  });

  it("reads out what is left once the choice rests", async () => {
    draw({ sources: [credit] });
    const region = document.querySelector("[data-slot=announcer]");
    expect(region).toBeEmptyDOMElement();
    await userEvent.click(box("Store credit"));
    await waitFor(() => expect(region).toHaveTextContent("Left to pay: €17.90"));
  });

  it("is there from the server, with what is used", () => {
    const html = renderToString(
      <StoreCredit
        currency="EUR"
        due="37.90"
        sources={[card]}
        defaultValue={{ card: "50" }}
        name="credit"
      />,
    );
    expect(html).toContain('name="credit[card]" value="37.90"');
    expect(html).toContain("Nothing left to pay");
  });
});

describe("StoreCreditCode", () => {
  const open = () => userEvent.click(screen.getByRole("button", { name: "Add a gift card" }));
  const field = () => screen.getByRole("textbox", { name: "Gift card code" });

  it("sends a code without its spaces and dashes, and ticks the card that comes", async () => {
    const onAdd = vi.fn();
    render(<WithCode onAdd={onAdd} />);
    await open();
    expect(field()).toHaveFocus();
    await userEvent.type(field(), " AB12-CD34 – EF56{Enter}");
    expect(onAdd.mock.calls).toEqual([["AB12CD34EF56", ""]]);
    await waitFor(() => expect(box(/4242/)).toBeChecked());
    expect(leftToPay()).toBe("Nothing left to pay");
    expect(screen.getByRole("button", { name: "Add a gift card" })).toHaveFocus();
  });

  it("keeps a refused code with its reason, and ticks nothing that comes later", async () => {
    render(<WithCode onAdd={() => ({ error: "This card is empty." })} />);
    await open();
    await userEvent.type(field(), "AB12{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("This card is empty.");
    expect(field()).toHaveValue("AB12");
    expect(field()).toBeInvalid();
    expect(field()).toHaveAccessibleDescription(/This card is empty/);
    await userEvent.type(field(), "3");
    expect(field()).toBeValid();
  });

  it("asks for the PIN when it is needed", async () => {
    const onAdd = vi.fn(() => ({ error: "" }));
    render(<WithCode onAdd={onAdd} withPin />);
    await open();
    await userEvent.type(field(), "AB12{Enter}");
    expect(onAdd).not.toHaveBeenCalled();
    const pin = screen.getByRole("textbox", { name: "PIN" });
    expect(pin).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("Enter the code and the PIN.");
    await userEvent.type(pin, "0099");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith("AB12", "0099");
    expect(await screen.findByText("This code is not known. Check the spelling.")).toBeVisible();
  });

  it("sends one code for two presses, and says when it could not ask", async () => {
    let fail: (reason: Error) => void = () => {};
    const onAdd = vi.fn(
      () =>
        new Promise<undefined>((_, reject) => {
          fail = reject;
        }),
    );
    const onError = vi.fn();
    draw({ children: <StoreCreditCode onAdd={onAdd} onError={onError} defaultCode="AB12" /> });
    const button = screen.getByRole("button", { name: "Add" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onAdd).toHaveBeenCalledTimes(1);
    const reason = new Error("offline");
    await act(async () => fail(reason));
    expect(onError).toHaveBeenCalledWith(reason);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not check the code. Try again.");
  });
});
