import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  ShippingOption,
  type ShippingOptionOwnProps,
  ShippingOptions,
  ShippingOptionsGroup,
  type ShippingOptionsProps,
} from "./shipping-options.js";

const standard: ShippingOptionOwnProps = {
  value: "standard",
  title: "Standard",
  arrives: ["2027-01-06", "2027-01-08"],
  price: "4.90",
};
const express: ShippingOptionOwnProps = {
  value: "express",
  title: "Express",
  arrives: "2027-01-05",
  price: 9.9,
};
const collect: ShippingOptionOwnProps = {
  value: "collect",
  title: "Collect it yourself",
  arrivesText: "Ready in two hours",
  price: 0,
};
const all = [express, standard, collect];

const Options = (props: Omit<ShippingOptionsProps, "ref">) => (
  <ShippingOptions
    currency="EUR"
    locale="en-IE"
    timeZone="Europe/Dublin"
    options={all}
    {...props}
  />
);
const radio = (name: string | RegExp) => screen.getByRole("radio", { name });
const chosen = () => screen.queryAllByRole("radio", { checked: true });

function Retried() {
  const [status, setStatus] = useState<ShippingOptionsProps["status"]>("error");
  return (
    <>
      <Options status={status} onRetry={() => setStatus("loading")} />
      <button type="button" onClick={() => setStatus("ready")}>
        Answer
      </button>
    </>
  );
}

const shops = (
  <>
    <p>Choose a shop</p>
    <input type="radio" name="shop" aria-label="Mill Lane" />
    <input aria-label="Who collects it" />
  </>
);
const WithShops = () => (
  <Options defaultValue="collect" options={[standard, { ...collect, children: shops }, express]} />
);

const Mine = () => <ShippingOption {...standard} />;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-02T10:00:00Z") });
});
afterEach(() => vi.useRealTimers());

it("puts the day first, and says day, service and price in the name", () => {
  render(<Options />);
  expect(screen.getByRole("radiogroup", { name: "Delivery" })).toBeInTheDocument();
  expect(screen.getAllByRole("radio").map((each) => each.getAttribute("aria-label"))).toEqual([
    "Tuesday, 5 January, Express, €9.90",
    "Wednesday, 6 January to Friday, 8 January, Standard, €4.90",
    "Ready in two hours, Collect it yourself, Free",
  ]);
  const text = screen.getAllByRole("radio").map((each) => each.parentElement?.textContent);
  expect(text).toEqual([
    "Tue, 5 JanExpress€9.90",
    "6–8 JanStandard€4.90",
    "Ready in two hoursCollect it yourselfFree",
  ]);
});

describe("the day", () => {
  const day = (
    props: Partial<ShippingOptionOwnProps>,
    more: Partial<ShippingOptionsProps> = {},
  ) => {
    const options = [{ value: "a", title: "Post", ...props }, collect];
    const { container, unmount } = render(<Options {...more} options={options} />);
    const [first] = container.querySelectorAll("[data-slot=choice-card]");
    const text = first?.querySelector("[data-slot=shipping-option-day]")?.textContent;
    unmount();
    return text;
  };

  it("is the one of the place it arrives at", () => {
    const at = new Date("2027-01-05T23:30:00Z");
    expect(day({ arrives: at }, { timeZone: "Europe/Vienna" })).toBe("Wed, 6 Jan");
    expect(day({ arrives: at }, { timeZone: "America/New_York" })).toBe("Tue, 5 Jan");
    // A day is a day everywhere.
    for (const timeZone of ["Pacific/Auckland", "America/Los_Angeles"]) {
      expect(day({ arrives: "2027-01-06" }, { timeZone })).toBe("Wed, 6 Jan");
    }
  });

  it("is written once for both ends of a range where they share it", () => {
    expect(day({ arrives: ["2027-01-30", "2027-02-02"] })).toBe("30 Jan – 2 Feb");
    expect(day({ arrives: ["2027-01-06", "2027-01-06"] })).toBe("Wed, 6 Jan");
    expect(day({ arrives: "2027-01-06" }, { locale: "de-AT" })).toBe("Mi., 6. Jän.");
  });

  it("is tomorrow only where it is tomorrow", () => {
    vi.setSystemTime(new Date("2027-01-05T23:30:00Z"));
    expect(day({ arrives: "2027-01-06" }, { timeZone: "America/New_York" })).toBe(
      "Tomorrow, 6 Jan",
    );
    expect(day({ arrives: "2027-01-06" }, { timeZone: "Europe/Vienna" })).toBe("Today, 6 Jan");
    expect(day({ arrives: "2027-01-07" }, { timeZone: "America/New_York" })).toBe("Thu, 7 Jan");
  });

  it("leaves the first line to the service when nobody knows it", () => {
    expect(day({})).toBeUndefined();
    render(<Options options={[{ value: "a", title: "By ship" }, collect]} />);
    expect(radio("By ship")).toBeInTheDocument();
  });
});

describe("the choice", () => {
  it("is left to people", async () => {
    const onValueChange = vi.fn();
    render(<Options onValueChange={onValueChange} />);
    expect(chosen()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText("€4.90"));
    expect(chosen()).toEqual([radio(/Standard/)]);
    expect(onValueChange.mock.calls).toEqual([["standard"]]);
  });

  it("follows its owner", () => {
    const { rerender } = render(<Options value={null} />);
    fireEvent.click(radio(/Standard/));
    expect(chosen()).toEqual([]);
    rerender(<Options value="express" />);
    expect(chosen()).toEqual([radio(/Express/)]);
  });

  it("stays when the new options still hold it", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Options defaultValue="standard" onValueChange={onValueChange} />);
    const cheaper = { ...standard, price: "2.90" };
    rerender(<Options options={[cheaper, collect]} onValueChange={onValueChange} />);
    expect(chosen()).toEqual([radio(/Standard, €2.90/)]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("isn't replaced in silence when it is gone", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Options defaultValue="express" onValueChange={onValueChange} />);
    rerender(<Options options={[standard, collect]} onValueChange={onValueChange} />);
    expect(chosen()).toEqual([]);
    expect(onValueChange.mock.calls).toEqual([[null]]);
    const said = "Express isn't available any more. Please choose again.";
    expect(screen.getByText(said)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(said));
    await userEvent.click(radio(/Standard/));
    expect(screen.queryByText(said, { ignore: "[role=status]" })).toBeNull();
  });

  it("is gone too when its option can't be had any more", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Options defaultValue="express" onValueChange={onValueChange} />);
    const off = { ...express, disabled: true, reason: "Not to islands" };
    rerender(<Options options={[off, standard, collect]} onValueChange={onValueChange} />);
    expect(chosen()).toEqual([]);
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(screen.getByText(/^Express isn't available any more/)).toBeInTheDocument();
  });

  it("is the first that can be had with autoSelect, and is told once", () => {
    const onValueChange = vi.fn();
    const off = { ...express, disabled: true };
    render(
      <StrictMode>
        <Options autoSelect options={[off, standard, collect]} onValueChange={onValueChange} />
      </StrictMode>,
    );
    expect(chosen()).toEqual([radio(/Standard/)]);
    expect(onValueChange.mock.calls).toEqual([["standard"]]);
  });

  it("is replaced with autoSelect, and a message says so", () => {
    const onValueChange = vi.fn();
    const props = { autoSelect: true, onValueChange };
    const { rerender } = render(<Options {...props} defaultValue="express" />);
    rerender(<Options {...props} options={[standard, collect]} />);
    expect(chosen()).toEqual([radio(/Standard/)]);
    expect(onValueChange.mock.calls).toEqual([["standard"]]);
    expect(
      screen.getByText("Express isn't available any more. Standard is chosen now."),
    ).toBeInTheDocument();
  });

  it("is told to an owner who doesn't listen, and not again and again", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Options value="gone" onValueChange={onValueChange} />);
    rerender(<Options value="gone" options={[...all]} onValueChange={onValueChange} />);
    expect(chosen()).toEqual([]);
    expect(onValueChange.mock.calls).toEqual([[null]]);
  });
});

describe("while a new address is worked out", () => {
  it("keeps the old options and the choice", async () => {
    const onValueChange = vi.fn();
    const props = { onValueChange, defaultValue: "standard" };
    const { container, rerender } = render(<Options {...props} />);
    rerender(<Options {...props} status="loading" />);
    expect(container.firstChild).toHaveAttribute("aria-busy", "true");
    expect(chosen()).toEqual([radio(/Standard/)]);
    rerender(<Options {...props} status="loading" options={[]} />);
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("Looking for the ways to get it")).toBeInTheDocument();
    rerender(<Options {...props} options={[standard, collect]} />);
    expect(container.firstChild).not.toHaveAttribute("aria-busy");
    expect(chosen()).toEqual([radio(/Standard/)]);
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("2 ways to get it"));
  });

  it("offers another try, and hands the focus on", async () => {
    render(<Retried />);
    // The old ones belong to another address.
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("The ways to get it couldn't be loaded.")).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Try again" });
    await userEvent.click(retry);
    expect(retry).toHaveFocus();
    expect(retry).toHaveAttribute("aria-busy", "true");
    fireEvent.click(screen.getByText("Answer"));
    expect(radio(/Express/)).toHaveFocus();
    expect(chosen()).toEqual([]);
  });
});

describe("no way at all", () => {
  it("says so, with what to do", () => {
    const onValueChange = vi.fn();
    const empty = <a href="#shops">Find a shop</a>;
    const { rerender } = render(<Options options={[]} empty={empty} />);
    expect(screen.getByText("We can't deliver to this address.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find a shop" })).toBeInTheDocument();
    rerender(<Options value="express" status="no-options" onValueChange={onValueChange} />);
    expect(screen.queryByRole("radio")).toBeNull();
    // The price of a way that is gone would stay in the total.
    expect(onValueChange.mock.calls).toEqual([[null]]);
  });
});

describe("one way only", () => {
  const sent = (form: HTMLElement) => [...new FormData(form as HTMLFormElement)];

  it("is a fact and no radio button, and the form gets it", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <form aria-label="Order">
        <Options options={[standard]} name="way" onValueChange={onValueChange} />
      </form>,
    );
    expect(screen.queryByRole("radio")).toBeNull();
    const fact = screen.getByRole("group", { name: "Delivery" });
    expect(fact).toHaveTextContent("6–8 JanStandard€4.90");
    expect(sent(screen.getByRole("form"))).toEqual([["way", "standard"]]);
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(
      <form aria-label="Order">
        <Options options={[standard]} name="way" onValueChange={onValueChange} autoSelect />
      </form>,
    );
    expect(onValueChange.mock.calls).toEqual([["standard"]]);
  });

  it("sends nothing when it can't be had, and says why", () => {
    render(
      <form aria-label="Order">
        <Options options={[{ ...standard, disabled: true, reason: "Too heavy" }]} name="way" />
      </form>,
    );
    expect(screen.getByText("Too heavy")).toBeInTheDocument();
    expect(sent(screen.getByRole("form"))).toEqual([]);
  });

  it("shows what belongs to it", () => {
    render(<Options options={[{ ...collect, children: <input aria-label="Shop" /> }]} />);
    expect(screen.getByRole("textbox", { name: "Shop" })).toBeInTheDocument();
  });

  it("stands in a server's HTML as in the browser's", async () => {
    const page = <Options options={[standard]} />;
    const root = document.createElement("div");
    root.innerHTML = renderToString(page);
    expect(root.querySelector("[role=radio]")).toBeNull();
    expect(root).toHaveTextContent("6–8 JanStandard€4.90");
    const onRecoverableError = vi.fn();
    const app = await act(() => hydrateRoot(root, page, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    act(() => app.unmount());
  });
});

describe("what belongs to an option", () => {
  it("shows only while that is chosen", async () => {
    render(<WithShops />);
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    await userEvent.click(radio(/Express/));
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });

  it("chooses no other option", async () => {
    render(<WithShops />);
    const field = screen.getByRole("textbox");
    await userEvent.click(field);
    await userEvent.keyboard("Ana{ArrowLeft}{ArrowDown}{ArrowUp}");
    expect(field).toHaveFocus();
    expect(field).toHaveValue("Ana");
    await userEvent.click(radio("Mill Lane"));
    expect(screen.getByRole("radio", { name: /Collect/ })).toBeChecked();
    // A press on its text leaves the focus where it is, too.
    field.focus();
    fireEvent.click(screen.getByText("Choose a shop"));
    expect(field).toHaveFocus();
  });
});

it("says why an option can't be had", async () => {
  render(
    <Options
      options={[
        { ...express, disabled: true, reason: "Not for parcels over 30 kg" },
        { ...standard, note: "With a signature" },
      ]}
    />,
  );
  expect(radio(/Express/)).toHaveAccessibleDescription("Not for parcels over 30 kg");
  expect(radio(/Standard/)).toHaveAccessibleDescription("With a signature");
  await userEvent.click(screen.getByText("Tue, 5 Jan"));
  expect(chosen()).toEqual([]);
});

it("leaves no line for a note that isn't there", () => {
  render(<Options options={[{ ...standard, note: false, icon: false }, collect]} />);
  expect(radio(/Standard/)).not.toHaveAccessibleDescription();
  expect(document.querySelector("[data-slot=choice-card-media]")).toBeNull();
  expect(document.querySelector("[data-slot=choice-card-description]")).toBeNull();
});

it("is one choice over several groups", async () => {
  render(
    <Options>
      <ShippingOptionsGroup label="To your door">
        <ShippingOption {...express} />
        <ShippingOption {...standard} />
      </ShippingOptionsGroup>
      <ShippingOptionsGroup label="Nearby">
        <ShippingOption {...collect} />
      </ShippingOptionsGroup>
    </Options>,
  );
  const near = screen.getByRole("group", { name: "Nearby" });
  await userEvent.click(within(near).getByRole("radio"));
  await userEvent.click(radio(/Express/));
  expect(chosen()).toEqual([radio(/Express/)]);
});

it("takes an option out of a component of the page's own", async () => {
  const onValueChange = vi.fn();
  render(
    <Options defaultValue="standard" autoSelect onValueChange={onValueChange}>
      <Mine />
      <ShippingOption {...express} />
    </Options>,
  );
  expect(chosen()).toEqual([radio(/Standard/)]);
  await userEvent.click(radio(/Express/));
  expect(onValueChange.mock.calls).toEqual([["express"]]);
});

it("sends the choice with its form, and goes back when that resets", async () => {
  const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    return [...new FormData(event.currentTarget)];
  });
  render(
    <form onSubmit={onSubmit}>
      <Options name="way" defaultValue="standard" />
      <button type="submit">Order</button>
      <button type="reset">Reset</button>
    </form>,
  );
  await userEvent.click(radio(/Express/));
  await userEvent.click(screen.getByText("Order"));
  expect(onSubmit).toHaveLastReturnedWith([["way", "express"]]);
  await userEvent.click(screen.getByText("Reset"));
  await waitFor(() => expect(chosen()).toEqual([radio(/Standard/)]));
});

it("takes the name and the errors of a Field", async () => {
  render(
    <Form>
      <Field name="way">
        <FieldLabel>How shall we send it?</FieldLabel>
        <Options required />
        <FieldError>Please choose one.</FieldError>
      </Field>
      <button type="submit">Order</button>
    </Form>,
  );
  const group = screen.getByRole("radiogroup", { name: "How shall we send it?" });
  await userEvent.click(screen.getByText("Order"));
  await waitFor(() => expect(group).toHaveAttribute("aria-invalid", "true"));
  expect(screen.getByText("Please choose one.")).toBeInTheDocument();
  // Each keeps its own name.
  expect(radio("Tuesday, 5 January, Express, €9.90")).toBeInTheDocument();
});

it("is out of use as a whole", () => {
  render(<Options disabled defaultValue="standard" />);
  for (const each of screen.getAllByRole("radio")) {
    expect(each).toHaveAttribute("aria-disabled", "true");
  }
  expect(chosen()).toEqual([radio(/Standard/)]);
});

it("takes other words, a class, a ref and props", () => {
  const ref = createRef<HTMLDivElement>();
  render(
    <ShippingOptions
      ref={ref}
      className="max-w-md"
      data-testid="ways"
      currency="EUR"
      locale="de-AT"
      options={[
        { ...standard, title: "Paket" },
        { ...collect, arrivesText: undefined },
      ]}
      labels={{ name: "Lieferung", free: "Gratis", range: (from, to) => `${from} bis ${to}` }}
    />,
  );
  expect(screen.getByRole("radiogroup", { name: "Lieferung" })).toBeInTheDocument();
  expect(
    radio(/^Mittwoch, 6\. Jänner bis Freitag, 8\. Jänner, Paket, €\s4,90$/),
  ).toBeInTheDocument();
  expect(radio(/Gratis/)).toBeInTheDocument();
  expect(screen.getByTestId("ways")).toHaveClass("max-w-md");
  expect(ref.current).toBe(screen.getByTestId("ways"));
});

it("has no accessibility violations", async () => {
  const { container, rerender } = render(<Options defaultValue="standard" />);
  await expectNoA11yViolations(container);
  rerender(
    <Options>
      <ShippingOptionsGroup label="Nearby">
        <ShippingOption {...collect}>
          <input aria-label="Shop" />
        </ShippingOption>
      </ShippingOptionsGroup>
    </Options>,
  );
  await expectNoA11yViolations(container);
  rerender(<Options options={[]} />);
  await expectNoA11yViolations(container);
});
