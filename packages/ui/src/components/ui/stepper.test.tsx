import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type Ref, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  type StepperItemProps,
  StepperList,
  type StepperProps,
  StepperTitle,
  StepperTrigger,
} from "./stepper.js";

const steps = ["cart", "address", "payment", "review"];
const titles = { cart: "Cart", address: "Address", payment: "Payment", review: "Review" };

const draw = (props: Partial<StepperProps> = {}) =>
  render(<Stepper steps={steps} titles={titles} {...props} />);

const item = (name: string) => screen.getByText(name).closest("li") as HTMLElement;

/** One step written out, for what `titles` can't say. */
function Step({ name, link, ...props }: StepperItemProps & { name: string; link?: string }) {
  return (
    <StepperItem {...props}>
      <StepperTrigger {...(link && { render: <a href={link}>{name}</a> })}>
        <StepperIndicator />
        <StepperTitle>{name}</StepperTitle>
      </StepperTrigger>
    </StepperItem>
  );
}

function Owner({ root }: { root: Ref<HTMLElement> }) {
  const [value, setValue] = useState("cart");
  return (
    <Stepper ref={root} className="max-w-md" steps={steps} value={value} onValueChange={setValue}>
      <StepperList className="gap-9">
        <StepperItem value="cart">
          <StepperTrigger>
            <StepperTitle>Cart</StepperTitle>
          </StepperTrigger>
        </StepperItem>
        <StepperItem value="address">
          <StepperTrigger onClick={(event) => event.preventDefault()}>
            <StepperTitle>Address</StepperTitle>
            <StepperDescription>Where it goes</StepperDescription>
          </StepperTrigger>
        </StepperItem>
      </StepperList>
    </Stepper>
  );
}

describe("Stepper", () => {
  it("says of each step where it stands, what it is called and that it is done", () => {
    draw({ defaultValue: "payment" });
    const nav = screen.getByRole("navigation", { name: "Progress" });
    expect(within(nav).getAllByRole("listitem")).toHaveLength(4);
    for (const name of [
      "Step 1 of 4, Cart, completed",
      "Step 2 of 4, Address, completed",
      "Step 3 of 4, Payment",
      "Step 4 of 4, Review",
    ]) {
      expect(within(nav).getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("marks exactly one step as the current one, and follows a press", async () => {
    const onValueChange = vi.fn();
    const { container } = draw({ onValueChange });
    await userEvent.click(screen.getByRole("button", { name: /Payment/ }));
    expect(onValueChange.mock.calls).toEqual([["payment"]]);
    const current = container.querySelectorAll("[aria-current]");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveAttribute("aria-current", "step");
    expect(current[0]).toHaveTextContent("Payment");
  });

  it("leaves the step to its owner", async () => {
    const onValueChange = vi.fn();
    draw({ value: "cart", onValueChange });
    await userEvent.click(screen.getByRole("button", { name: /Review/ }));
    expect(onValueChange).toHaveBeenCalledWith("review");
    expect(item("Cart")).toHaveAttribute("data-current");
  });

  it("keeps later steps of a linear one in reach of Tab, but not of a press", async () => {
    const onValueChange = vi.fn();
    draw({ linear: true, defaultValue: "address", onValueChange });
    const later = screen.getByRole("button", { name: /Review/ });
    expect(later).toHaveAttribute("aria-disabled", "true");
    expect(later).toBeEnabled();
    later.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.click(later);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /Cart/ }));
    expect(onValueChange).toHaveBeenCalledWith("cart");
  });

  it("keeps an error on a step that is done, and says it instead of that", () => {
    render(
      <Stepper steps={["cart", "address"]} value="address">
        <StepperList>
          <Step value="cart" name="Cart" status="error" />
          <Step value="address" name="Address" status="loading" />
        </StepperList>
      </Stepper>,
    );
    expect(
      screen.getByRole("button", { name: "Step 1 of 2, Cart, needs attention" }),
    ).toBeEnabled();
    expect(item("Cart")).toHaveAttribute("data-status", "error");
    expect(item("Cart")).toHaveAttribute("data-done");
    expect(screen.getByRole("button", { name: "Step 2 of 2, Address, loading" })).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  it("keeps the current step by its name when another comes before it", () => {
    const { rerender } = draw({ defaultValue: "payment" });
    rerender(
      <Stepper
        steps={["cart", "gift", "address", "payment", "review"]}
        titles={{ ...titles, gift: "Gift" }}
      />,
    );
    expect(screen.getByRole("button", { name: "Step 4 of 5, Payment" })).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  it("shows a current step as done when `completed` says so", () => {
    draw({ readOnly: true, value: "review", completed: steps });
    const last = item("Review");
    expect(last).toHaveAttribute("data-done");
    expect(last).toHaveAttribute("aria-current", "step");
    expect(last).toHaveTextContent("Review, completed");
  });

  it("is a plain list with a name when it is read-only or compact", () => {
    const { rerender, container } = draw({ readOnly: true, defaultValue: "address" });
    const plain = () => {
      expect(screen.queryByRole("navigation")).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.getByRole("list", { name: "Progress" })).toBeInTheDocument();
      expect(container.querySelectorAll("[aria-current=step]")).toHaveLength(1);
    };
    plain();
    rerender(<Stepper steps={steps} titles={titles} variant="compact" value="address" />);
    plain();
  });

  it("follows links by themselves, and takes the address from one that is locked", async () => {
    const onValueChange = vi.fn();
    render(
      <Stepper
        steps={["cart", "address", "payment"]}
        value="cart"
        linear
        onValueChange={onValueChange}
      >
        <StepperList>
          <Step value="cart" name="Cart" link="#cart" />
          <Step value="address" name="Address" link="#address" />
          <Step value="payment" name="Payment" link="#payment" />
        </StepperList>
      </Stepper>,
    );
    const cart = screen.getByRole("link", { name: /Cart/ });
    expect(cart).toHaveAttribute("href", "#cart");
    expect(cart).not.toHaveAttribute("type");
    await userEvent.click(cart);
    expect(onValueChange).not.toHaveBeenCalled();
    const locked = screen.getByRole("link", { name: /Payment/ });
    expect(locked).not.toHaveAttribute("href");
    expect(locked).toHaveAttribute("aria-disabled", "true");
    expect(locked).toHaveAttribute("tabindex", "0");
  });

  it("takes one step out of use, or all of them", () => {
    const { rerender } = render(
      <Stepper steps={["cart", "address"]}>
        <StepperList>
          <Step value="cart" name="Cart" />
          <Step value="address" name="Address" disabled />
        </StepperList>
      </Stepper>,
    );
    expect(screen.getByRole("button", { name: /Cart/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Address/ })).toBeDisabled();
    rerender(<Stepper steps={steps} titles={titles} disabled />);
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
  });

  it("draws no line for one step, no list for none, and no item it doesn't know", () => {
    const { container, rerender } = draw({ steps: ["cart"] });
    expect(container.querySelector("[data-slot=stepper-line]")).toBeNull();
    rerender(<Stepper steps={[]} titles={titles} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
    rerender(
      <Stepper steps={["cart"]}>
        <StepperList>
          <Step value="cart" name="Cart" />
          <Step value="gone" name="Gone" />
        </StepperList>
      </Stepper>,
    );
    expect(screen.queryByText("Gone")).toBeNull();
  });

  it("shows what the current step asks for, and keeps the rest hidden where it is told to", async () => {
    draw({
      children: (
        <>
          <StepperContent value="cart">Two lamps</StepperContent>
          <StepperContent value="address" keepMounted>
            <input aria-label="Street" />
          </StepperContent>
        </>
      ),
    });
    expect(screen.getByText("Two lamps")).toBeVisible();
    const street = screen.getByLabelText("Street");
    expect(street).not.toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /Address/ }));
    expect(screen.queryByText("Two lamps")).toBeNull();
    expect(screen.getByLabelText("Street")).toBe(street);
    expect(street).toBeVisible();
  });

  it("is a group and no landmark once forms stand between the steps", () => {
    render(
      <Stepper steps={["cart"]} orientation="vertical">
        <StepperList>
          <StepperItem value="cart">
            <StepperTrigger>
              <StepperTitle>Cart</StepperTitle>
            </StepperTrigger>
            <StepperContent>Two lamps</StepperContent>
          </StepperItem>
        </StepperList>
      </Stepper>,
    );
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("group", { name: "Progress" })).toHaveTextContent("Two lamps");
  });

  it("keeps a mark that something is wrong in front of an icon of the caller's", () => {
    const indicator = (status?: "error") => (
      <Stepper steps={["cart"]}>
        <StepperList>
          <StepperItem value="cart" status={status}>
            <StepperIndicator data-testid="mark">*</StepperIndicator>
          </StepperItem>
        </StepperList>
      </Stepper>
    );
    const { rerender } = render(indicator());
    expect(screen.getByTestId("mark")).toHaveTextContent("*");
    rerender(indicator("error"));
    expect(screen.getByTestId("mark")).toHaveTextContent("!");
  });

  it("speaks another language", () => {
    draw({
      label: "Fortschritt",
      value: "address",
      labels: { position: (step, count) => `Schritt ${step} von ${count}`, completed: "erledigt" },
    });
    expect(screen.getByRole("navigation", { name: "Fortschritt" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Schritt 1 von 4, Cart, erledigt" }),
    ).toBeInTheDocument();
  });

  it("comes from the server with the right states, and is taken over without a word", async () => {
    const page = (
      <StrictMode>
        <Stepper steps={steps} titles={titles} defaultValue="payment" />
      </StrictMode>
    );
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(page);
    expect(container.querySelectorAll("[aria-current=step]")).toHaveLength(1);
    expect(container.querySelectorAll("li[data-done]")).toHaveLength(2);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(container, page));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    act(() => root.unmount());
    container.remove();
  });

  it("hands on refs, classes and handlers, and lets a handler stop the press", async () => {
    const ref = createRef<HTMLElement>();
    render(<Owner root={ref} />);
    expect(ref.current).toHaveClass("max-w-md");
    expect(screen.getByRole("list")).toHaveClass("gap-9");
    await userEvent.click(screen.getByRole("button", { name: /Address ?\. Where it goes/ }));
    expect(item("Cart")).toHaveAttribute("data-current");
  });

  it("has nothing that axe finds", async () => {
    const { container } = draw({ defaultValue: "address", linear: true });
    await expectNoA11yViolations(container);
  });
});
