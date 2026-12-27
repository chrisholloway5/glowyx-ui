import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MoneyProvider } from "../../hooks/use-money.js";
import { Button } from "./button.js";
import {
  CartLine,
  CartLineActions,
  CartLineImage,
  CartLineNote,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  type CartLineProps,
  CartLineQuantity,
  CartLineRemove,
  type CartLineStatus,
  CartLineTitle,
} from "./cart-line.js";

const spoken = () => document.querySelector("[data-slot=cart-line] > [role=status]")?.textContent;
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);

function Shop({ children }: { children: ReactNode }) {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul>{children}</ul>
    </MoneyProvider>
  );
}

function Line(props: Partial<Omit<CartLineProps, "ref">> & { note?: string }) {
  const { note, ...line } = props;
  return (
    <CartLine name="Linen shirt" quantity={2} {...line}>
      <CartLineImage />
      <CartLineTitle />
      <CartLineOptions>
        <CartLineOption label="Size" value="M" />
      </CartLineOptions>
      {note && <CartLineNote tone="warning">{note}</CartLineNote>}
      <CartLineQuantity max={5} />
      <CartLinePrice value="90.00" each="49.00" />
      <CartLineActions>
        <CartLineRemove />
        <Button>Save for later</Button>
      </CartLineActions>
    </CartLine>
  );
}

function Undoable({ restorable = true }: { restorable?: boolean }) {
  const [status, setStatus] = useState<CartLineStatus>("default");
  return (
    <CartLine
      name="Linen shirt"
      status={status}
      onRestore={restorable ? () => setStatus("default") : undefined}
    >
      <CartLineTitle />
      <CartLineRemove onRemove={() => setStatus("removed")} />
    </CartLine>
  );
}

const draw = (children: ReactNode) => render(children, { wrapper: Shop });

afterEach(() => {
  vi.useRealTimers();
});

it("is a list item whose controls are named after it", () => {
  draw(<Line />);
  const line = within(screen.getByRole("listitem"));
  expect(line.getByRole("textbox", { name: "Quantity, Linen shirt" })).toHaveValue("2");
  expect(line.getByRole("button", { name: "Increase quantity of Linen shirt" })).toBeVisible();
  expect(line.getByRole("button", { name: "Remove Linen shirt" })).toHaveTextContent("Remove");
  expect(slot("cart-line-title")).toHaveTextContent("Linen shirt");
  expect(line.getByRole("term")).toHaveTextContent("Size");
  expect(line.getByRole("definition")).toHaveTextContent("M");
});

describe("removing", () => {
  it("leaves a line with Undo that takes the focus, and gives it back", async () => {
    draw(<Undoable />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Linen shirt" }));
    expect(slot("cart-line-gone")).toHaveTextContent("Linen shirt removed");
    expect(slot("cart-line-title")).toBeNull();
    const undo = screen.getByRole("button", { name: "Undo removing Linen shirt" });
    expect(undo).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Remove Linen shirt" })).toHaveFocus();
  });

  it("is said once, and so is the return", () => {
    vi.useFakeTimers();
    draw(<Undoable />);
    fireEvent.click(screen.getByRole("button"));
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("Linen shirt removed");
    fireEvent.click(screen.getByRole("button"));
    act(() => vi.advanceTimersByTime(400));
    expect(spoken()).toBe("Linen shirt is back in the cart");
  });

  it("keeps the focus in the line when it can't be undone", async () => {
    draw(<Undoable restorable={false} />);
    await userEvent.click(screen.getByRole("button"));
    expect(screen.queryByRole("button")).toBeNull();
    expect(slot("cart-line-gone")).toHaveFocus();
  });

  it("moves no focus when it comes from elsewhere", () => {
    const { rerender } = draw(<Line />);
    rerender(<Line status="removed" onRestore={() => {}} />);
    expect(document.body).toHaveFocus();
  });
});

describe("the price", () => {
  const price = () => slot("cart-line-price")?.textContent;
  const only = (quantity: number | undefined, value: string, each: string) => (
    <CartLine name="Linen shirt" quantity={quantity}>
      <CartLinePrice value={value} each={each} />
    </CartLine>
  );

  it("is the one it is given, and that of one only for several", () => {
    const { rerender } = draw(only(2, "90.00", "49.00"));
    // Not 98: a discount for two is none of our business.
    expect(price()).toBe("€90.00€49.00 each");
    rerender(only(1, "45.00", "49.00"));
    expect(price()).toBe("€45.00");
    rerender(only(undefined, "90.00", "49.00"));
    expect(price()).toBe("€90.00€49.00 each");
    rerender(only(undefined, "49.00", "49.00"));
    expect(price()).toBe("€49.00");
  });

  it("is free for a gift, and has the former one beside it", () => {
    draw(
      <CartLine name="Tote bag">
        <CartLinePrice value={0} was="8.00" />
      </CartLine>,
    );
    expect(slot("price-current")).toHaveTextContent("Free");
    expect(slot("price-was")).toHaveTextContent("Was €8.00");
  });

  it("steps back while a change is saved, and nothing else does", () => {
    draw(<Line status="pending" />);
    expect(slot("cart-line-price")).toHaveAttribute("aria-busy", "true");
    expect(slot("price")).toHaveAttribute("data-tone", "muted");
    expect(screen.getByRole("textbox")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Remove Linen shirt" })).toBeEnabled();
  });
});

it("has no controls when it is read-only", () => {
  draw(<Line readOnly />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(slot("cart-line-quantity")).toHaveTextContent("Qty 2");
});

it("can only be removed when it can't be bought any more", () => {
  draw(<Line status="unavailable" />);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(slot("cart-line-price")).toHaveTextContent("€90.00Not counted");
  expect(screen.getByRole("button", { name: "Remove Linen shirt" })).toBeEnabled();
});

it("tells the quantity by its unit where it is a text", () => {
  draw(
    <CartLine name="Apples" readOnly quantity={1.5}>
      <CartLineQuantity unit="kilogram" />
    </CartLine>,
  );
  expect(slot("cart-line-quantity")).toHaveTextContent("Qty 1.5 kg");
});

it("links its notes to the quantity, and lets them go", () => {
  const { rerender } = draw(<Line note="Only 2 left" />);
  const quantity = () => screen.getByRole("textbox");
  expect(quantity()).toHaveAccessibleDescription(/Only 2 left/);
  rerender(<Line />);
  expect(quantity()).not.toHaveAccessibleDescription();
});

it("says the number on the picture in words", () => {
  draw(
    <CartLine name="Linen shirt">
      <CartLineImage count={3} />
    </CartLine>,
  );
  expect(slot("cart-line-count")?.querySelector(".sr-only")).toHaveTextContent("Qty 3");
});

it("speaks another language", () => {
  draw(
    <Line
      labels={{ remove: "Entfernen", removeName: (name) => `Entfernen: ${name}` }}
      name="Leinenhemd"
    />,
  );
  expect(screen.getByRole("button", { name: "Entfernen: Leinenhemd" })).toHaveTextContent(
    "Entfernen",
  );
});

it("says before a note that warns, or that something went wrong, what it is", () => {
  draw(
    <CartLine name="Leinenhemd" labels={{ warning: "Achtung:" }}>
      <CartLineNote tone="warning">Nur noch 2</CartLineNote>
      <CartLineNote tone="error">Nicht gespeichert</CartLineNote>
      <CartLineNote>Ab Lager</CartLineNote>
    </CartLine>,
  );
  const said = [...document.querySelectorAll("[data-slot=cart-line-note]")].map((one) =>
    one.textContent?.replace(/\s+/g, " ").trim(),
  );
  expect(said).toEqual(["Achtung: Nur noch 2", "Error: Nicht gespeichert", "Ab Lager"]);
});

it("renders on a server, with its live region", () => {
  const html = renderToString(
    <Shop>
      <Line />
    </Shop>,
  );
  expect(html).toContain("€90.00");
  expect(html).toContain('data-slot="announcer"');
});

it("has no accessibility violations", async () => {
  const { container } = draw(
    <>
      <Line note="Only 2 left" />
      <Line status="removed" onRestore={() => {}} />
      <Line status="unavailable" />
      <Line readOnly density="compact" />
    </>,
  );
  await expectNoA11yViolations(container);
});
