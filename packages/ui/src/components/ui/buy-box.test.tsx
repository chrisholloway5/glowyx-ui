import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  BuyBox,
  BuyBoxAction,
  type BuyBoxAnswer,
  BuyBoxDelivery,
  BuyBoxOptions,
  type BuyBoxOrder,
  BuyBoxPrice,
  BuyBoxPromises,
  type BuyBoxProps,
  BuyBoxQuantity,
  BuyBoxRating,
  BuyBoxStock,
  BuyBoxTitle,
  type BuyBoxVariant,
  useBuyBox,
} from "./buy-box.js";
import { VariantOption } from "./variant-picker.js";

interface CoatVariant extends BuyBoxVariant {
  warehouse: string;
}

const make = (
  colour: string,
  size: string,
  stock: number,
  rest: Partial<CoatVariant> = {},
): CoatVariant => ({
  id: `${colour}-${size}`,
  options: { Colour: colour, Size: size },
  price: "129.00",
  stock,
  warehouse: "Linz",
  ...rest,
});

const coat = {
  name: "Rain coat",
  options: [
    { name: "Colour", values: [{ value: "Moss" }, { value: "Clay" }] },
    { name: "Size", values: [{ value: "S" }, { value: "M" }, { value: "L" }] },
  ],
  variants: [
    make("Moss", "S", 14),
    make("Moss", "M", 2),
    make("Moss", "L", 0),
    make("Clay", "S", 14, { price: "119.00", was: "129.00" }),
    make("Clay", "M", 14),
    make("Clay", "L", 0, { ahead: "pre-order" }),
  ],
  rating: 4.3,
  reviews: 128,
};
const bowl = { name: "Bowl", options: [], variants: [{ id: "bowl", options: {}, price: "24.00" }] };
const mossM = { Colour: "Moss", Size: "M" };

/** Stands for a gallery or a bar of one's own. */
function Echo() {
  const { variant, names, quantity, status } = useBuyBox<CoatVariant>();
  return (
    <output data-testid="echo">
      {[variant?.id, variant?.warehouse, names.join(), quantity, status].join(" ")}
    </output>
  );
}

function Shop({ children, ...props }: Partial<BuyBoxProps<CoatVariant>>) {
  return (
    <BuyBox product={coat} currency="EUR" locale="en-IE" {...props}>
      <Echo />
      <BuyBoxTitle />
      <BuyBoxRating href="#reviews" />
      <BuyBoxPrice />
      <BuyBoxOptions />
      <BuyBoxStock />
      <BuyBoxQuantity />
      <BuyBoxAction />
      <BuyBoxDelivery arrivesText="In two days" />
      <BuyBoxPromises items={[{ text: "Free returns", href: "/returns" }, { text: "Repairs" }]} />
      {children}
    </BuyBox>
  );
}

const slot = (name: string) => document.querySelector(`[data-slot=${name}]`) as HTMLElement;
const button = () => slot("add-to-cart-button-button");
const choose = (name: string | RegExp) => userEvent.click(screen.getByRole("radio", { name }));
const echo = () => screen.getByTestId("echo").textContent;
const price = () => slot("price");

it("is a region with the product's name, its stars and its heading", async () => {
  render(<Shop />);
  const region = screen.getByRole("region", { name: "Rain coat" });
  expect(within(region).getByRole("heading", { level: 1 })).toHaveTextContent("Rain coat");
  expect(within(region).getByRole("link", { name: /4\.3.*128/ })).toHaveAttribute(
    "href",
    "#reviews",
  );
  await expectNoA11yViolations(region);
});

it("chooses nothing by itself, and says the lowest price until then", async () => {
  render(<Shop />);
  for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
  expect(price()).toHaveTextContent(/From.*€119\.00/);
  expect(slot("buy-box-stock")).toBeEmptyDOMElement();
  // All that is green costs the same.
  await choose("Moss");
  expect(price()).toHaveTextContent(/€129\.00/);
  expect(price()).not.toHaveTextContent(/From/);
  await choose("Clay");
  await choose("S");
  expect(price()).toHaveTextContent(/€119\.00.*€129\.00/);
});

it("leads to the size that is missing, and is never out of use for it", async () => {
  const onAdd = vi.fn();
  render(<Shop defaultValue={{ Colour: "Moss" }} onAdd={onAdd} />);
  expect(button()).toBeEnabled();
  await userEvent.click(button());
  expect(onAdd).not.toHaveBeenCalled();
  expect(screen.getByRole("radio", { name: "S" })).toHaveFocus();
  expect(slot("field-error")).toHaveTextContent("Choose a size");
  expect(slot("variant-picker")).toHaveAccessibleDescription("Choose a size");
  await choose("S");
  // It fades first.
  await waitFor(() => expect(slot("field-error")).toBeNull());
  await userEvent.click(button());
  expect(onAdd).toHaveBeenCalledOnce();
});

it("hands over the variant that it was given, with all its fields", async () => {
  const onAdd = vi.fn((_: BuyBoxOrder<CoatVariant>) => {});
  const onValueChange = vi.fn();
  render(<Shop onAdd={onAdd} onValueChange={onValueChange} />);
  await choose("Clay");
  await choose("M");
  expect(onValueChange).toHaveBeenLastCalledWith(
    { Colour: "Clay", Size: "M" },
    expect.objectContaining({ variant: coat.variants[4], changed: ["Size"] }),
  );
  await userEvent.click(screen.getByRole("button", { name: /Increase/ }));
  await userEvent.click(button());
  expect(onAdd).toHaveBeenCalledExactlyOnceWith({ variant: coat.variants[4], quantity: 2 });
  expect(onAdd.mock.calls[0]?.[0].variant).toBe(coat.variants[4]);
});

it("takes the quantity down with the stock, and says so", async () => {
  const onQuantityChange = vi.fn();
  render(
    <Shop
      defaultValue={{ Colour: "Moss", Size: "S" }}
      defaultQuantity={5}
      onQuantityChange={onQuantityChange}
    />,
  );
  expect(slot("buy-box-fewer")).toBeNull();
  await choose("M");
  expect(onQuantityChange).toHaveBeenCalledExactlyOnceWith(2);
  expect(slot("buy-box-fewer")).toHaveTextContent("Only 2 left, so the quantity is now 2.");
  expect(echo()).toContain("Moss-M Linz Moss,M 2");
  // It isn't five again behind somebody's back.
  await choose("S");
  expect(echo()).toContain("Moss-S Linz Moss,S 2");
  expect(slot("buy-box-fewer")).toBeNull();
});

it("adds nothing without a cart, and doesn't say that it did", async () => {
  render(<Shop defaultValue={mossM} />);
  await userEvent.click(button());
  expect(echo()).toBe("Moss-M Linz Moss,M 1 idle");
});

it("goes no higher than one order may have", () => {
  render(<Shop max={4} defaultQuantity={9} defaultValue={{ Colour: "Moss", Size: "S" }} />);
  expect(echo()).toContain("Moss,S 4");
  expect(slot("buy-box-fewer")).toBeNull();
});

describe("adding", () => {
  it("tells one page and one bar the same, and adds once", async () => {
    let answer: (answer?: BuyBoxAnswer) => void = () => {};
    const onAdd = vi.fn(
      () =>
        new Promise<BuyBoxAnswer>((resolve) => {
          answer = resolve;
        }),
    );
    render(
      <Shop defaultValue={mossM} onAdd={onAdd}>
        <div data-testid="bar">
          <BuyBoxAction buttonOnly />
        </div>
      </Shop>,
    );
    const inBar = within(screen.getByTestId("bar")).getByRole("button");
    act(() => {
      button().click();
      button().click();
    });
    await userEvent.click(inBar);
    expect(onAdd).toHaveBeenCalledOnce();
    expect(inBar).toHaveAttribute("aria-busy", "true");
    await act(async () => answer());
    expect(button().closest("[data-status]")).toHaveAttribute("data-status", "added");
    // Only the one that was pressed says how it went, or it would be heard twice.
    expect(inBar.closest("[data-status]")).toHaveAttribute("data-status", "idle");
  });

  it("keeps the choice when it fails, and says why", async () => {
    const onAdd = vi.fn(async () => ({ error: "Somebody else took the last one." }));
    render(<Shop defaultValue={mossM} onAdd={onAdd} />);
    await userEvent.click(button());
    expect(slot("inline-message")).toHaveTextContent("Somebody else took the last one.");
    expect(echo()).toBe("Moss-M Linz Moss,M 1 error");
    await choose("S");
    expect(slot("inline-message")).toBeNull();
    expect(echo()).toBe("Moss-S Linz Moss,S 1 idle");
  });

  it("has words of its own for a request that broke, and hands the error on", async () => {
    const onError = vi.fn();
    const broken = new Error("503");
    render(<Shop defaultValue={mossM} onAdd={() => Promise.reject(broken)} onError={onError} />);
    await userEvent.click(button());
    await waitFor(() => expect(onError).toHaveBeenCalledExactlyOnceWith(broken));
    expect(slot("inline-message")).toHaveTextContent("That didn't work. Please try again.");
  });
});

describe("another choice while a request is on its way", () => {
  function wait() {
    let answer: (answer?: BuyBoxAnswer) => void = () => {};
    const request = () =>
      new Promise<BuyBoxAnswer>((resolve) => {
        answer = resolve;
      });
    return { request, answer: (what?: BuyBoxAnswer) => act(async () => answer(what)) };
  }

  it("says of the one that was added that it is in the cart, and not of the one that shows", async () => {
    const { request, answer } = wait();
    render(<Shop defaultValue={mossM} onAdd={request} />);
    await userEvent.click(button());
    await choose("S");
    await answer();
    const said = await screen.findByText(/added to cart/);
    expect(said).toHaveTextContent("Rain coat, Moss, M added to cart");
  });

  it("names the one that couldn't be added, and offers to add the one that shows", async () => {
    const { request, answer } = wait();
    render(<Shop defaultValue={mossM} onAdd={request} />);
    await userEvent.click(button());
    await choose("S");
    await answer({ error: "Somebody else took the last one." });
    expect(slot("inline-message")).toHaveTextContent(
      "Rain coat, Moss, M: Somebody else took the last one.",
    );
    expect(button().closest("[data-status]")).toHaveAttribute("data-status", "idle");
  });

  it("leaves the focus where it is when the notice of another one is noted late", async () => {
    const { request, answer } = wait();
    render(<Shop defaultValue={{ Colour: "Moss", Size: "L" }} onNotify={request} />);
    await userEvent.click(button());
    await userEvent.type(screen.getByRole("textbox", { name: "Your email" }), "a@example.com");
    await userEvent.keyboard("{Enter}");
    await choose("S");
    await answer();
    await choose(/^L/);
    expect(slot("buy-box-noted")).toHaveTextContent("a@example.com");
    expect(screen.getByRole("radio", { name: /^L/ })).toHaveFocus();
  });
});

it("has the button again when what was out of stock is left for what isn't", async () => {
  const { rerender } = render(
    <Shop defaultValue={{ Colour: "Moss", Size: "L" }} onNotify={() => {}} />,
  );
  await userEvent.click(button());
  await choose("M");
  button().focus();
  const variants = coat.variants.map((each) => ({ ...each, stock: 0 }));
  rerender(<Shop product={{ ...coat, variants }} onNotify={() => {}} />);
  expect(button()).toHaveFocus();
  expect(button()).toHaveTextContent("Tell me when it is back");
});

describe("a choice that came from a link", () => {
  it("leads to the size that this product doesn't have", async () => {
    render(<Shop defaultValue={{ Colour: "Moss", Size: "XXL" }} />);
    expect(button()).toHaveTextContent("Choose a size");
    expect(echo()).toContain("Moss 1");
    await userEvent.click(button());
    expect(screen.getByRole("radio", { name: "S" })).toHaveFocus();
  });

  it("leads to the last option when the values were never made together", async () => {
    const product = { ...coat, variants: coat.variants.filter(({ id }) => id !== "Clay-M") };
    render(<Shop product={product} defaultValue={{ Colour: "Clay", Size: "M" }} />);
    expect(button()).toHaveTextContent("Choose a size");
    expect(price()).toHaveTextContent(/From.*€119\.00/);
    await userEvent.click(button());
    expect(screen.getAllByRole("radio")[2]).toHaveFocus();
  });
});

it("sells on without a limit where the shop says so, whatever the stock", async () => {
  const onAdd = vi.fn();
  const product = {
    ...coat,
    variants: coat.variants.map((each) => ({ ...each, stock: 0, available: true })),
  };
  render(<Shop product={product} defaultValue={mossM} defaultQuantity={3} onAdd={onAdd} />);
  expect(slot("buy-box-stock")).not.toHaveTextContent("Out of stock");
  await userEvent.click(button());
  expect(onAdd).toHaveBeenCalledExactlyOnceWith({ variant: product.variants[1], quantity: 3 });
});

describe("what is sold out", () => {
  const mossL = { Colour: "Moss", Size: "L" };

  it("can be chosen, and offers nothing without onNotify", async () => {
    render(<Shop defaultValue={{ Colour: "Moss" }} />);
    await choose(/^L/);
    expect(slot("buy-box-stock")).toHaveTextContent("Out of stock");
    expect(button()).toHaveTextContent("Sold out");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(slot("delivery-estimate")).toBeNull();
    await userEvent.click(button());
    expect(screen.queryByRole("textbox", { name: "Your email" })).toBeNull();
  });

  it("takes an address in the button's place, and says what was noted", async () => {
    const onNotify = vi.fn(async () => {});
    render(<Shop defaultValue={mossL} onNotify={onNotify} />);
    await userEvent.click(button());
    const email = screen.getByRole("textbox", { name: "Your email" });
    expect(email).toHaveFocus();
    await userEvent.type(email, "ida@example.com{Enter}");
    expect(onNotify).toHaveBeenCalledExactlyOnceWith({
      variant: coat.variants[2],
      email: "ida@example.com",
    });
    await waitFor(() => expect(slot("buy-box-noted")).toHaveFocus());
    expect(slot("buy-box-noted")).toHaveTextContent(
      "We will write to ida@example.com when Rain coat, Moss, L is back.",
    );
    await choose("S");
    expect(slot("buy-box-noted")).toBeNull();
    expect(button()).toHaveTextContent("Add to cart");
  });

  it("shows at the field why an address can't be noted", async () => {
    render(<Shop defaultValue={mossL} onNotify={async () => ({ error: "We know this one." })} />);
    await userEvent.click(button());
    await userEvent.type(screen.getByRole("textbox", { name: "Your email" }), "a@example.com");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(slot("field-error")).toHaveTextContent("We know this one."));
  });

  it("is led to the field from a bar, which has no room for it", async () => {
    render(
      <Shop defaultValue={mossL} onNotify={() => {}}>
        <div data-testid="bar">
          <BuyBoxAction buttonOnly />
        </div>
      </Shop>,
    );
    const bar = within(screen.getByTestId("bar"));
    await userEvent.click(bar.getByRole("button"));
    expect(screen.getByRole("textbox", { name: "Your email" })).toHaveFocus();
    await userEvent.click(bar.getByRole("button"));
    expect(screen.getAllByRole("textbox", { name: "Your email" })).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Your email" })).toHaveFocus();
  });
});

it("sells what isn't there yet, when the shop says so", async () => {
  const onAdd = vi.fn();
  render(<Shop defaultValue={{ Colour: "Clay", Size: "L" }} onAdd={onAdd} />);
  expect(button()).toHaveTextContent("Pre-order");
  expect(slot("buy-box-stock")).toHaveTextContent("Pre-order");
  await userEvent.click(button());
  expect(onAdd).toHaveBeenCalledOnce();
});

it("shows no options for a thing of one kind", async () => {
  const onAdd = vi.fn();
  render(
    <BuyBox product={bowl} currency="EUR" locale="en-IE" onAdd={onAdd}>
      <BuyBoxTitle headingLevel={2} />
      <BuyBoxRating />
      <BuyBoxPrice />
      <BuyBoxOptions />
      <BuyBoxAction />
    </BuyBox>,
  );
  expect(slot("variant-picker")).toBeNull();
  expect(slot("rating-display")).toBeNull();
  expect(price()).toHaveTextContent("€24.00");
  await userEvent.click(button());
  expect(onAdd).toHaveBeenCalledExactlyOnceWith({ variant: bowl.variants[0], quantity: 1 });
});

it("leaves the choice to its owner", async () => {
  const onValueChange = vi.fn();
  const { rerender } = render(<Shop value={mossM} onValueChange={onValueChange} />);
  await choose("S");
  expect(onValueChange).toHaveBeenCalledOnce();
  expect(screen.getByRole("radio", { name: "M" })).toBeChecked();
  rerender(<Shop value={{ Colour: "Moss", Size: "S" }} />);
  expect(screen.getByRole("radio", { name: "S" })).toBeChecked();
});

it("lets a handler refuse a choice", async () => {
  render(<Shop defaultValue={mossM} onValueChange={(_, details) => details.cancel()} />);
  await choose("S");
  expect(screen.getByRole("radio", { name: "M" })).toBeChecked();
  expect(echo()).toContain("Moss-M");
});

it("takes options in another order, with a size guide beside one", () => {
  render(
    <BuyBox product={coat} currency="EUR">
      <BuyBoxOptions>
        <VariantOption name="Size" action={<a href="#sizes">Size guide</a>} />
        <VariantOption name="Colour" />
      </BuyBoxOptions>
    </BuyBox>,
  );
  expect(screen.getAllByRole("radiogroup")[0]).toHaveAccessibleName(/Size/);
  expect(screen.getByRole("link", { name: "Size guide" })).toBeInTheDocument();
});

it("asks for the option that comes first on the page, and leads to it", async () => {
  render(
    <BuyBox product={coat} currency="EUR">
      <BuyBoxOptions>
        <VariantOption name="Size" />
        <VariantOption name="Colour" />
      </BuyBoxOptions>
      <BuyBoxAction />
    </BuyBox>,
  );
  await userEvent.click(button());
  // The words of the button and the place it leads to are about the same option.
  expect(slot("field-error")).toHaveTextContent("Choose a colour");
  expect(screen.getByRole("radio", { name: "Moss" })).toHaveFocus();
});

it("draws the whole box on a server", () => {
  const html = renderToString(<Shop defaultValue={mossM} />);
  expect(html).toContain("Rain coat");
  expect(html).toContain("129.00");
  expect(html).toContain("Only 2 left");
});

it("passes on props, classes, refs and render, and says where a part belongs", () => {
  const ref = createRef<HTMLElement>();
  render(
    <BuyBox product={bowl} ref={ref} className="gap-1" render={<article />} id="buy">
      <BuyBoxTitle className="text-lg">A bowl</BuyBoxTitle>
    </BuyBox>,
  );
  expect(ref.current?.tagName).toBe("ARTICLE");
  expect(ref.current).toHaveAttribute("id", "buy");
  expect(ref.current).toHaveClass("gap-1");
  expect(screen.getByRole("heading")).toHaveClass("text-lg");
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<BuyBoxTitle />)).toThrow("BuyBoxTitle belongs inside a BuyBox.");
});
