import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import {
  CheckoutAddress,
  CheckoutAside,
  type CheckoutAttempt,
  CheckoutContact,
  CheckoutDelivery,
  CheckoutFrame,
  type CheckoutFrameProps,
  CheckoutGroup,
  CheckoutHeader,
  CheckoutMain,
  CheckoutPayment,
  CheckoutPlaceOrder,
  type CheckoutPlaceOrderProps,
  CheckoutSummaryBar,
  type CheckoutValues,
  useCheckoutDraft,
} from "./checkout-parts.js";
import { ErrorSummary } from "./error-summary.js";
import { Form } from "./form.js";
import { OrderSummaryTotal } from "./order-summary.js";

const deliveries = [
  { value: "post", title: "By post", price: "4.90" },
  { value: "courier", title: "By courier", price: "9.90" },
];
const filled: CheckoutValues = {
  email: "ida@example.com",
  "delivery.name": "Ida",
  "delivery.line1": "Quay Street 12",
  "delivery.city": "Galway",
  "delivery.country": "IE",
  shipping: "post",
};
const saved = [
  {
    id: "home",
    label: "Home",
    usual: true,
    address: { name: "Ida", line1: "Quay Street 12", city: "Galway", country: "IE" },
  },
  {
    id: "work",
    label: "Work",
    address: { name: "Ida", line1: "Mill Lane 3", city: "Ennis", country: "IE" },
  },
];

function Shop({
  onPlaceOrder,
  ...props
}: Partial<CheckoutFrameProps> & Pick<CheckoutPlaceOrderProps, "onPlaceOrder">) {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <CheckoutFrame total="63.90" summary={<OrderSummaryTotal />} {...props}>
        <CheckoutHeader shop="Pellwick" href="/cart">
          <a href="/help">Help</a>
        </CheckoutHeader>
        <CheckoutSummaryBar />
        <CheckoutMain>
          <Form aria-label="Checkout">
            <ErrorSummary />
            <CheckoutContact />
            <CheckoutAddress />
            <CheckoutDelivery options={deliveries} currency="EUR" />
            <CheckoutPayment>
              <input name="payment.holder" aria-label="Card holder" />
            </CheckoutPayment>
            <CheckoutPlaceOrder onPlaceOrder={onPlaceOrder} />
          </Form>
        </CheckoutMain>
        <CheckoutAside />
      </CheckoutFrame>
    </MoneyProvider>
  );
}

const email = () => screen.getByRole("textbox", { name: "Email" });
const order = () => screen.getByRole("button", { name: /Place order|Order placed|Paid/ });
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`) as HTMLElement;

beforeEach(() => sessionStorage.clear());

it("has a region with a heading for each group, and the shop's name as a link", async () => {
  render(<Shop />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Checkout");
  expect(screen.getByRole("link", { name: "Pellwick" })).toHaveAttribute("href", "/cart");
  for (const name of ["Contact", "Delivery address", "Delivery", "Payment"]) {
    const region = screen.getByRole("region", { name });
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent(name);
  }
  // Without the bar and the aside: jsdom knows no container's width, and shows both.
  await expectNoA11yViolations(slot("checkout-main"));
});

it("tells the browser what it may fill in, and says why it asks", () => {
  render(
    <Form>
      <CheckoutContact phone="optional" news />
      <CheckoutAddress />
    </Form>,
  );
  expect(email()).toHaveAttribute("autocomplete", "email");
  const phone = screen.getByRole("textbox", { name: /Phone/ });
  expect(phone).toHaveAttribute("autocomplete", "tel");
  expect(phone).not.toBeRequired();
  expect(phone).toHaveAccessibleDescription("Only so that the driver can reach you.");
  expect(screen.getByRole("checkbox", { name: "Send me news and offers" })).not.toBeChecked();
  expect(screen.getByRole("textbox", { name: "Full name" })).toHaveAttribute(
    "autocomplete",
    "shipping name",
  );
});

it("says one total in the bar, in the aside and on the button", () => {
  const { rerender } = render(<Shop />);
  const says = (total: string) => {
    expect(slot("checkout-summary-bar")).toHaveTextContent(total);
    expect(slot("checkout-aside")).toHaveTextContent(total);
    expect(order()).toHaveTextContent(total);
  };
  says("€63.90");
  rerender(<Shop total="68.90" />);
  says("€68.90");
});

it("has the summary's words and its heading from the page, in the bar and in the aside", () => {
  render(
    <MoneyProvider currency="EUR" locale="de">
      <CheckoutFrame
        total="64.90"
        summary={<OrderSummaryTotal />}
        summaryLabels={{
          title: "Deine Bestellung",
          total: "Summe",
          barTotal: (total) => `, zusammen ${total}`,
        }}
        summaryLevel={3}
      >
        <CheckoutSummaryBar />
        <CheckoutAside />
      </CheckoutFrame>
    </MoneyProvider>,
  );
  const names = screen.getAllByRole("heading", { level: 3 }).map((one) => one.textContent);
  expect(names[0]).toContain("Deine Bestellung, zusammen");
  expect(names[1]).toBe("Deine Bestellung");
  expect(document.body.textContent).not.toMatch(/Order summary|, total|Total/);
});

it("asks about a mistyped address in the page's language, and says what is wrong with one", async () => {
  const user = userEvent.setup();
  render(
    <CheckoutFrame>
      <CheckoutContact
        labels={{
          emailCheck: (email) => <>Meinst du {email}?</>,
          emailField: { use: (email) => `${email} nehmen`, invalid: "Das ist keine Adresse" },
        }}
      />
    </CheckoutFrame>,
  );
  const email = screen.getByRole("textbox", { name: "Email" });
  await user.type(email, "ida@gmial.com");
  await user.tab();
  expect(await screen.findByRole("button", { name: "ida@gmail.com nehmen" })).toBeDefined();
  expect(document.body.textContent).toContain("Meinst du ida@gmail.com?");
  await user.clear(email);
  await user.type(email, "ida@");
  await user.tab();
  expect(await screen.findByText("Das ist keine Adresse")).toBeDefined();
});

it("shows its own words for what is missing, and the summary leads to the first wrong field", async () => {
  const onPlaceOrder = vi.fn();
  render(<Shop onPlaceOrder={onPlaceOrder} />);
  await userEvent.click(order());
  await waitFor(() => expect(slot("error-summary")).toBeInTheDocument());
  expect(onPlaceOrder).not.toHaveBeenCalled();
  const summary = within(slot("error-summary"));
  expect(summary.getByText(/Choose a delivery/)).toBeInTheDocument();
  await userEvent.click(summary.getByRole("link", { name: /Enter your email address/ }));
  expect(email()).toHaveFocus();
});

it("shows what the server found wrong at the field with that name", () => {
  render(
    <Form errors={{ email: "This address bounces.", "delivery.city": "No such town." }}>
      <CheckoutContact />
      <CheckoutAddress countries={["IE"]} />
    </Form>,
  );
  expect(screen.getByText("This address bounces.")).toBeInTheDocument();
  expect(screen.getByText("No such town.")).toBeInTheDocument();
});

describe("CheckoutAddress", () => {
  it("keeps the name and the town when the country changes", async () => {
    const onAddressChange = vi.fn();
    render(
      <CheckoutFrame defaultValues={filled}>
        <CheckoutAddress onAddressChange={onAddressChange} />
      </CheckoutFrame>,
    );
    const country = screen.getByRole("combobox", { name: "Country" });
    await userEvent.click(country);
    await userEvent.clear(country);
    await userEvent.type(country, "Germany");
    await userEvent.click(await screen.findByRole("option", { name: /Germany/ }));
    expect(onAddressChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: "Ida", city: "Galway", country: "DE" }),
    );
    expect(screen.getByRole("textbox", { name: "Full name" })).toHaveValue("Ida");
  });

  it("asks for a second address only when the bill goes elsewhere", async () => {
    render(<CheckoutAddress countries={["IE"]} />);
    expect(screen.getAllByRole("textbox", { name: "Full name" })).toHaveLength(1);
    await userEvent.click(
      screen.getByRole("checkbox", { name: "The billing address is the same" }),
    );
    const billing = screen.getByRole("group", { name: "Billing address" });
    expect(within(billing).getByRole("textbox", { name: "Full name" })).toHaveAttribute(
      "autocomplete",
      "billing name",
    );
  });

  it("takes saved addresses that come late, and still has the choice of a draft", () => {
    const page = (list: typeof saved, before?: string) => (
      <CheckoutFrame defaultValues={{ "delivery.saved": before }}>
        <CheckoutAddress saved={list} countries={["IE"]} />
      </CheckoutFrame>
    );
    const { rerender, unmount } = render(page([]));
    rerender(page(saved));
    expect(screen.getByRole("radio", { name: /Home/ })).toBeChecked();
    unmount();
    const again = render(page([], "work"));
    again.rerender(page(saved, "work"));
    expect(screen.getByRole("radio", { name: /Work/ })).toBeChecked();
    // One that was taken off the list isn't changed for another behind somebody's back.
    again.rerender(page(saved.slice(0, 1), "work"));
    expect(screen.getByRole("radio", { name: /Home/ })).not.toBeChecked();
  });

  it("starts with the usual one of the saved, and brings the fields for another", async () => {
    const onAddressChange = vi.fn();
    render(
      <Form aria-label="Address">
        <CheckoutAddress saved={saved} countries={["IE"]} onAddressChange={onAddressChange} />
      </Form>,
    );
    const form = screen.getByRole("form", { name: "Address" }) as HTMLFormElement;
    expect(new FormData(form).get("delivery.saved")).toBe("home");
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: /Work/ }));
    expect(onAddressChange).toHaveBeenLastCalledWith(saved[1]?.address);
    await userEvent.click(screen.getByRole("radio", { name: "Another address" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Full name" }), "Noor");
    // What was typed is still there after a look at another one.
    await userEvent.click(screen.getByRole("radio", { name: /Work/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Another address" }));
    expect(screen.getByRole("textbox", { name: "Full name" })).toHaveValue("Noor");
  });
});

describe("CheckoutDelivery", () => {
  it("lets people choose between a parcel and a shop", async () => {
    const onWayChange = vi.fn();
    const onOptionChange = vi.fn();
    render(
      <CheckoutDelivery
        options={deliveries}
        currency="EUR"
        pickup={<p>Our two shops</p>}
        onWayChange={onWayChange}
        onOptionChange={onOptionChange}
      />,
    );
    await userEvent.click(screen.getByRole("radio", { name: /By courier/ }));
    expect(onOptionChange).toHaveBeenLastCalledWith("courier");
    await userEvent.click(screen.getByRole("radio", { name: "I pick it up" }));
    expect(onWayChange).toHaveBeenCalledExactlyOnceWith("pickup");
    expect(screen.getByText("Our two shops")).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /By courier/ })).toBeNull();
  });
});

it("still has the delivery after a look at the shops", async () => {
  render(
    <Form aria-label="Way">
      <CheckoutDelivery options={deliveries} currency="EUR" pickup={<p>Our two shops</p>} />
    </Form>,
  );
  await userEvent.click(screen.getByRole("radio", { name: /By courier/ }));
  await userEvent.click(screen.getByRole("radio", { name: "I pick it up" }));
  await userEvent.click(screen.getByRole("radio", { name: "Deliver it to me" }));
  expect(screen.getByRole("radio", { name: /By courier/ })).toBeChecked();
  const form = screen.getByRole("form", { name: "Way" }) as HTMLFormElement;
  expect(new FormData(form).get("shipping")).toBe("courier");
});

describe("CheckoutPayment", () => {
  it("has no field of its own", () => {
    render(<CheckoutPayment />);
    expect(screen.getByText("The fields of your payment provider stand here.")).toBeVisible();
    expect(slot("checkout-payment").querySelector("input, button, iframe")).toBeNull();
  });
});

describe("CheckoutPlaceOrder", () => {
  it("sends nothing a second time while the first waits", async () => {
    let answer = () => {};
    const onPlaceOrder = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          answer = resolve;
        }),
    );
    render(<Shop defaultValues={filled} onPlaceOrder={onPlaceOrder} />);
    // Twice at once, before anything is drawn again.
    act(() => {
      order().click();
      order().click();
    });
    await userEvent.click(order());
    expect(onPlaceOrder).toHaveBeenCalledOnce();
    await act(async () => answer());
    await waitFor(() => expect(order()).toHaveAccessibleName(/Paid|Order placed/));
    await userEvent.click(order());
    expect(onPlaceOrder).toHaveBeenCalledOnce();
  });

  it("hands over the sum and what the form holds", async () => {
    const onPlaceOrder = vi.fn(async (_: CheckoutAttempt) => {});
    render(<Shop defaultValues={filled} onPlaceOrder={onPlaceOrder} />);
    await userEvent.click(order());
    const [[{ amount, data, id }]] = onPlaceOrder.mock.calls as [[CheckoutAttempt]];
    expect(amount).toBe("63.90");
    expect(id).toMatch(/.{8,}/);
    expect(data.get("email")).toBe("ida@example.com");
    expect(data.get("delivery.city")).toBe("Galway");
    expect(data.get("shipping")).toBe("post");
  });

  it("keeps the id after a lost answer, and takes a new one after a refusal", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ids: string[] = [];
    const answers = [
      () => Promise.reject(new Error("offline")),
      async () => ({ error: "Your bank said no." }),
      async () => undefined,
    ];
    const onPlaceOrder = ({ id }: CheckoutAttempt) => {
      ids.push(id);
      return answers[ids.length - 1]?.();
    };
    const button = createRef<HTMLElement>();
    const pay = (status?: CheckoutPlaceOrderProps["status"]) => (
      <CheckoutPlaceOrder
        ref={button}
        type="button"
        amount="5"
        currency="EUR"
        status={status}
        onPlaceOrder={onPlaceOrder}
      />
    );
    const { rerender } = render(pay());
    await act(async () => button.current?.click());
    // Somebody has looked it up: the order isn't there, and may be sent again.
    rerender(pay("idle"));
    await act(async () => button.current?.click());
    await act(async () => button.current?.click());
    expect(ids).toHaveLength(3);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[1]);
  });
});

function Kept({ name = "test" }: { name?: string }) {
  const draft = useCheckoutDraft(name);
  return (
    <CheckoutFrame draft={draft} defaultValues={{ "delivery.country": "IE" }}>
      <CheckoutMain>
        <CheckoutContact news />
        <CheckoutAddress />
        <CheckoutGroup title="Note">
          <textarea
            aria-label="Note"
            defaultValue={String(draft.values.note ?? "")}
            onChange={(event) => draft.keep({ note: event.target.value })}
          />
        </CheckoutGroup>
        <CheckoutPayment>
          <input
            aria-label="Card number"
            onChange={(event) => draft.keep({ "payment.number": event.target.value })}
          />
        </CheckoutPayment>
      </CheckoutMain>
    </CheckoutFrame>
  );
}

/** What its page wants to hear of. */
interface SentProps {
  option: (option: string | null) => void;
  way: (way: string) => void;
  address: (address: object) => void;
}

function Sent({ option, way, address }: SentProps) {
  return (
    <CheckoutFrame draft={useCheckoutDraft("sent")}>
      <CheckoutMain>
        <CheckoutAddress countries={["IE"]} onAddressChange={address} />
        <CheckoutDelivery
          options={deliveries}
          currency="EUR"
          pickup={<p>Our two shops</p>}
          onOptionChange={option}
          onWayChange={way}
        />
      </CheckoutMain>
    </CheckoutFrame>
  );
}

/** Whose page knows an address. */
function Known() {
  const start = { ...filled, "delivery.line2": "Flat 3" };
  return (
    <CheckoutFrame draft={useCheckoutDraft("known")} defaultValues={start}>
      <CheckoutMain>
        <CheckoutAddress countries={["IE"]} />
      </CheckoutMain>
    </CheckoutFrame>
  );
}

interface LateProps {
  list: typeof saved;
  onAddressChange: (address: object) => void;
}

function Late({ list, onAddressChange }: LateProps) {
  return (
    <CheckoutFrame draft={useCheckoutDraft("late")}>
      <CheckoutAddress saved={list} countries={["IE"]} onAddressChange={onAddressChange} />
    </CheckoutFrame>
  );
}

interface WayProps {
  pickup?: string;
  onWayChange: (way: string) => void;
}

function Way(props: WayProps) {
  return (
    <CheckoutFrame draft={useCheckoutDraft("way")}>
      <CheckoutDelivery options={deliveries} currency="EUR" {...props} />
    </CheckoutFrame>
  );
}

/** As a reload does it. */
function leave(unmount: () => void) {
  act(() => void window.dispatchEvent(new Event("pagehide")));
  unmount();
}
const stored = () => JSON.stringify({ ...sessionStorage });

describe("useCheckoutDraft", () => {
  it("puts back what was entered, says so, and can forget it", async () => {
    const first = render(<Kept />);
    expect(slot("checkout-restored")).toBeEmptyDOMElement();
    await userEvent.type(email(), "ida@example.com");
    await userEvent.type(screen.getByRole("textbox", { name: "Full name" }), "Ida");
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "Ring twice");
    await userEvent.click(screen.getByRole("checkbox", { name: /news/ }));
    leave(first.unmount);

    render(<Kept />);
    expect(email()).toHaveValue("ida@example.com");
    expect(screen.getByRole("textbox", { name: "Full name" })).toHaveValue("Ida");
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("Ring twice");
    expect(screen.getByRole("checkbox", { name: /news/ })).toBeChecked();
    expect(slot("checkout-restored")).toHaveTextContent("What you entered before is filled in");

    await userEvent.click(screen.getByRole("button", { name: "Start afresh" }));
    expect(email()).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("");
    expect(slot("checkout-column")).toHaveFocus();
    expect(slot("checkout-restored")).toBeEmptyDOMElement();
    expect(sessionStorage).toHaveLength(0);
  });

  it("never holds anything of the payment", async () => {
    const { unmount } = render(<Kept />);
    await userEvent.type(email(), "ida@example.com");
    await userEvent.type(screen.getByRole("textbox", { name: "Card number" }), "4242");
    leave(unmount);
    expect(stored()).toContain("ida@example.com");
    // Without the time it was stored at, which can have the same digits.
    expect(stored().replace(/at\W+\d{13}/g, "")).not.toMatch(/4242|payment/);
  });

  it("tells the page what came back, since the total depends on it", async () => {
    const heard = { option: vi.fn(), way: vi.fn(), address: vi.fn() };
    const first = render(<Sent {...heard} />);
    // Nothing is told of an empty page.
    for (const each of Object.values(heard)) expect(each).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole("textbox", { name: "Full name" }), "Ida");
    await userEvent.click(screen.getByRole("radio", { name: /By courier/ }));
    leave(first.unmount);
    for (const each of Object.values(heard)) each.mockClear();

    render(<Sent {...heard} />);
    expect(heard.option).toHaveBeenLastCalledWith("courier");
    expect(heard.way).toHaveBeenLastCalledWith("ship");
    expect(heard.address).toHaveBeenLastCalledWith(expect.objectContaining({ name: "Ida" }));
    await userEvent.click(screen.getByRole("button", { name: "Start afresh" }));
    expect(heard.option).toHaveBeenLastCalledWith(null);
    expect(heard.address).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ name: expect.anything() }),
    );
  });

  it("keeps a line empty that was emptied, though the page filled it in", async () => {
    const second = () => document.querySelector<HTMLInputElement>('[name="delivery.line2"]');
    const { unmount } = render(<Known />);
    expect(second()).toHaveValue("Flat 3");
    await userEvent.clear(second() as HTMLInputElement);
    leave(unmount);
    render(<Known />);
    expect(slot("checkout-restored")).not.toBeEmptyDOMElement();
    // Or the parcel goes to a door that nobody lives behind any more.
    expect(second()?.value ?? "").toBe("");
  });

  it("tells the page of a saved address that comes later than the draft", async () => {
    const heard = vi.fn();
    const first = render(<Late list={saved} onAddressChange={heard} />);
    await userEvent.click(screen.getByRole("radio", { name: /Work/ }));
    leave(first.unmount);
    const second = render(<Late list={[]} onAddressChange={heard} />);
    second.rerender(<Late list={saved} onAddressChange={heard} />);
    expect(screen.getByRole("radio", { name: /Work/ })).toBeChecked();
    expect(heard).toHaveBeenLastCalledWith(saved[1]?.address);
  });

  it("doesn't say that somebody picks it up when the cart can't be collected any more", async () => {
    const onWayChange = vi.fn();
    const first = render(<Way pickup="Our two shops" onWayChange={onWayChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "I pick it up" }));
    leave(first.unmount);
    render(<Way onWayChange={onWayChange} />);
    expect(screen.getByRole("radio", { name: /By post/ })).toBeInTheDocument();
    expect(onWayChange).toHaveBeenLastCalledWith("ship");
  });

  it("begins anew for somebody else, and puts nothing of the first into their draft", async () => {
    const { rerender, unmount } = render(<Kept name="ida" />);
    await userEvent.type(email(), "ida@example.com");
    // Signed out, without a new page.
    rerender(<Kept name="noor" />);
    expect(email()).toHaveValue("");
    await userEvent.type(email(), "noor@example.com");
    leave(unmount);
    expect(sessionStorage.getItem("glowyx-draft-noor")).toMatch(/noor@/);
    expect(sessionStorage.getItem("glowyx-draft-noor")).not.toMatch(/ida@/);
    expect(sessionStorage.getItem("glowyx-draft-ida")).toMatch(/ida@/);
  });

  it("says nothing of a draft in which everything was taken back", async () => {
    const { unmount } = render(<Kept />);
    await userEvent.type(email(), "i{Backspace}");
    leave(unmount);
    render(<Kept />);
    expect(slot("checkout-restored")).toBeEmptyDOMElement();
  });

  it("isn't disturbed by typing: a field keeps its focus and its text", async () => {
    render(<Kept />);
    await userEvent.type(email(), "ida");
    expect(email()).toHaveFocus();
    expect(email()).toHaveValue("ida");
  });
});

it("leaves the heading out for a step that has one, and names its choices all the same", () => {
  render(
    <Form>
      <CheckoutAddress title={null} saved={saved} labels={{ name: "Where to" }} />
      <CheckoutDelivery title={null} options={deliveries} currency="EUR" pickup={<p>Shops</p>} />
    </Form>,
  );
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getByRole("radiogroup", { name: "Where to" })).toBeInTheDocument();
  expect(screen.getByRole("radiogroup", { name: "Delivery or pickup" })).toBeInTheDocument();
});

it("draws the whole page on a server", () => {
  const html = renderToString(<Shop defaultValues={filled} />);
  expect(html).toContain('value="ida@example.com"');
  expect(html).toContain('value="Galway"');
  expect(html).not.toContain("What you entered before");
});

it("passes on props, classes, refs and render", () => {
  const ref = createRef<HTMLElement>();
  render(
    <CheckoutFrame>
      <CheckoutMain ref={ref} className="px-1" render={<main />} id="fields">
        <CheckoutGroup title="Note" headingLevel={3} action={<a href="/x">More</a>} />
      </CheckoutMain>
    </CheckoutFrame>,
  );
  expect(ref.current?.tagName).toBe("MAIN");
  expect(ref.current).toHaveAttribute("id", "fields");
  expect(ref.current).toHaveClass("px-1");
  expect(screen.getByRole("heading", { level: 3, name: "Note" })).toBeInTheDocument();
  fireEvent.blur(ref.current as HTMLElement);
});
