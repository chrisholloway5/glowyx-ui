import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Form } from "./form.js";
import {
  GiftOptions,
  GiftOptionsMessage,
  type GiftOptionsProps,
  GiftOptionsReceipt,
} from "./gift-options.js";

const wraps = [
  { id: "kraft", label: "Kraft paper", price: 0 },
  { id: "linen", label: "Linen cloth", price: "6.50" },
  { id: "box", label: "Gift box", price: 9, disabled: true },
];
const money = { currency: "EUR", locale: "en-IE" };
const full: GiftOptionsProps["value"] = {
  gift: true,
  wrap: "linen",
  to: "Ada",
  from: "Joan",
  message: "Happy birthday!\nJoan",
  hidePrices: true,
};
const theSwitch = () => screen.getByRole("switch", { name: "This is a gift" });

describe("GiftOptions", () => {
  it("opens the rest with one switch, and hides the prices to begin with", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <GiftOptions ref={ref} wraps={wraps} {...money} onValueChange={onValueChange} id="gift" />,
    );
    expect(container.firstElementChild).toBe(ref.current);
    expect(theSwitch()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText("Message")).toBeNull();
    await userEvent.click(theSwitch());
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: true, hidePrices: true });
    expect(theSwitch()).toHaveAttribute("aria-expanded", "true");
    expect(theSwitch()).toHaveFocus();
    const panel = document.getElementById(theSwitch().getAttribute("aria-controls") ?? "");
    expect(panel).toContainElement(screen.getByLabelText("Message"));
    expect(screen.getByText(/^A slip without prices/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("switch", { name: "Send no prices along" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: true, hidePrices: false });
    expect(screen.getByText(/^The bill with the prices/)).toBeInTheDocument();
  });

  it("reports nothing else once it is off, and has it all again when it is back on", async () => {
    const onValueChange = vi.fn();
    render(
      <GiftOptions defaultValue={full} wraps={wraps} {...money} onValueChange={onValueChange} />,
    );
    await userEvent.type(screen.getByLabelText("To"), "!");
    await userEvent.click(theSwitch());
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: false });
    await userEvent.click(theSwitch());
    expect(onValueChange).toHaveBeenLastCalledWith({ ...full, to: "Ada!" });
  });

  it("chooses a wrapping whose name holds the price, and none by its own card", async () => {
    const onValueChange = vi.fn();
    render(
      <GiftOptions
        defaultValue={{ gift: true }}
        wraps={wraps}
        {...money}
        onValueChange={onValueChange}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Wrapping" });
    expect(within(group).getByRole("radio", { name: "No wrapping" })).toBeChecked();
    expect(within(group).getByRole("radio", { name: "Kraft paper Free" })).toBeEnabled();
    const box = within(group).getByRole("radio", { name: "Gift box €9.00" });
    expect(box).toHaveAccessibleDescription("Sold out");
    await userEvent.click(within(group).getByRole("radio", { name: "Linen cloth €6.50" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: true, wrap: "linen" });
    await userEvent.click(within(group).getByRole("radio", { name: "No wrapping" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: true });
  });

  it("offers one kind of wrapping as a checkbox", async () => {
    const onValueChange = vi.fn();
    render(
      <GiftOptions
        defaultValue={{ gift: true }}
        wraps={wraps.slice(1, 2)}
        {...money}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.queryByRole("radio")).toBeNull();
    const box = screen.getByRole("checkbox", { name: "Linen cloth €6.50" });
    await userEvent.click(box);
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: true, wrap: "linen" });
    await userEvent.click(box);
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: true });
  });

  it("says which of several goods is the gift", () => {
    render(<GiftOptions itemName="Linen shirt" />);
    expect(screen.getByRole("switch", { name: "Linen shirt is a gift" })).not.toBeChecked();
  });

  it("follows its owner", () => {
    const { rerender } = render(<GiftOptions value={{ gift: false }} />);
    rerender(<GiftOptions value={full} wraps={wraps} {...money} />);
    expect(screen.getByLabelText("From")).toHaveValue("Joan");
    expect(screen.getByRole("radio", { name: "Linen cloth €6.50" })).toBeChecked();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <GiftOptions value={full} wraps={wraps} suggestions={["Hello"]} preview {...money} />,
    );
    await expectNoA11yViolations(container);
  });

  it("is drawn by a server", () => {
    expect(renderToString(<GiftOptions />)).toContain("This is a gift");
  });
});

describe("the message", () => {
  const withMessage = (message: string, props: GiftOptionsProps = {}) => (
    <GiftOptions defaultValue={{ gift: true, message }} {...props}>
      <GiftOptionsMessage />
    </GiftOptions>
  );
  const text = () => screen.getByRole("textbox", { name: "Message" });

  it("keeps a text that is too long, and says by how much", async () => {
    const onValueChange = vi.fn();
    render(withMessage("", { maxLength: 10, onValueChange }));
    await userEvent.click(text());
    await userEvent.paste("Happy birthday");
    expect(text()).toHaveValue("Happy birthday");
    expect(onValueChange).toHaveBeenLastCalledWith({ gift: true, message: "Happy birthday" });
    expect(text()).toBeInvalid();
    expect(screen.getByText("4 characters too many", { selector: "[aria-hidden]" })).toBeVisible();
  });

  it("counts a family of emoji as one character, and a line break as a line", () => {
    const { unmount } = render(withMessage("👨‍👩‍👧‍👦👍🏽", { maxLength: 2 }));
    expect(text()).not.toBeInvalid();
    unmount();
    render(withMessage("a\nb\n\nc", { maxLines: 3 }));
    expect(text()).toBeInvalid();
    expect(screen.getByText("The card has room for 3 lines, and this has 4.")).toBeInTheDocument();
  });

  it("names what can't be printed, once each", () => {
    render(withMessage("I ♥ you ♥ 🎉", { allowed: /[\p{L}\p{P}]/gu }));
    expect(text()).toHaveAccessibleDescription(/The card can't show these: ♥ 🎉/);
    expect(text()).toHaveValue("I ♥ you ♥ 🎉");
  });

  it("offers suggestions for an empty text only, and goes to the text with one", async () => {
    render(withMessage("", { suggestions: ["Happy birthday!", "Thank you!"] }));
    const ideas = screen.getByRole("group", { name: "Ideas for the message" });
    await userEvent.click(within(ideas).getByRole("button", { name: "Thank you!" }));
    expect(text()).toHaveValue("Thank you!");
    expect(text()).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
    await userEvent.clear(text());
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("draws the card as it is printed, and hides that from screen readers", () => {
    render(withMessage("Hello\nyou", { preview: true }));
    const card = document.querySelector("[data-slot=gift-options-preview]");
    expect(card).toHaveAttribute("aria-hidden", "true");
    expect(card).toHaveTextContent("Hello you");
  });
});

describe("in a form", () => {
  it("sends what is chosen under one prefix, and is stopped by a text that is too long", async () => {
    const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
    });
    render(
      <Form onSubmit={onSubmit} data-testid="form">
        <GiftOptions
          name="present"
          defaultValue={{ ...full, gift: true }}
          wraps={wraps}
          maxLength={21}
          {...money}
        />
        <button type="submit">Buy</button>
      </Form>,
    );
    const form = screen.getByTestId<HTMLFormElement>("form");
    expect(Object.fromEntries(new FormData(form))).toEqual({
      present: "on",
      "present.hidePrices": "on",
      "present.wrap": "linen",
      "present.to": "Ada",
      "present.from": "Joan",
      "present.message": "Happy birthday!\nJoan",
    });
    await userEvent.type(screen.getByLabelText("Message"), "na!");
    await userEvent.click(screen.getByRole("button", { name: "Buy" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("The message is 2 characters too long.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Message"), "{Backspace}{Backspace}{Backspace}");
    await userEvent.click(screen.getByRole("button", { name: "Buy" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("goes back to its start when the form is reset, and forgets what was typed", async () => {
    const onValueChange = vi.fn();
    render(
      <form>
        <GiftOptions onValueChange={onValueChange} />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(theSwitch());
    await userEvent.type(screen.getByLabelText("To"), "Ada");
    onValueChange.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => {
      await new Promise((done) => setTimeout(done, 5));
    });
    expect(theSwitch()).not.toBeChecked();
    // Like every other control: a reset is the form's own doing.
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(theSwitch());
    expect(screen.getByLabelText("To")).toHaveValue("");
  });

  it("is out of use as a whole when disabled", () => {
    render(<GiftOptions defaultValue={full} wraps={wraps} {...money} disabled />);
    expect(theSwitch()).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByLabelText("Message")).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Kraft paper Free" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});

describe("read only", () => {
  it("draws nothing when it is no gift", () => {
    const { container } = render(<GiftOptions readOnly value={{ gift: false }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("says what was chosen, with the lines of the message", async () => {
    const onEdit = vi.fn();
    const { container } = render(
      <GiftOptions readOnly value={full} wraps={wraps} onEdit={onEdit} />,
    );
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByText("Linen cloth")).toBeInTheDocument();
    expect(screen.getByText("Happy birthday!", { exact: false }).textContent).toBe(full?.message);
    expect(screen.getByText(/^A slip without prices/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Edit/ }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);
  });
});

it("read only, says nothing of wrappings in a shop that has none", () => {
  const { rerender } = render(<GiftOptions readOnly value={{ gift: true, to: "Ada" }} />);
  expect(screen.queryByText("Wrapping")).toBeNull();
  rerender(<GiftOptions readOnly value={{ gift: true, to: "Ada" }} wraps={wraps} />);
  expect(screen.getByText("No wrapping")).toBeInTheDocument();
});

it("says where a part belongs that stands alone", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<GiftOptionsReceipt />)).toThrow(/must be placed inside GiftOptions/);
  vi.restoreAllMocks();
});
