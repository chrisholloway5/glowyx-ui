import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Address } from "../../lib/address-formats.js";
import { AddressCheck, type AddressCheckProps } from "./address-check.js";
import { Field, FieldError } from "./field.js";
import { Form } from "./form.js";

const typed: Address = {
  name: "Ana Reyes",
  line1: "Kadeweg 63",
  city: "Amsterdam",
  postalCode: "1001 GV",
  country: "NL",
};
const known: Address = { ...typed, name: undefined, postalCode: "1016 GV" };

function Check(props: Partial<AddressCheckProps>) {
  return <AddressCheck entered={typed} suggested={known} from="NL" locale="en" {...props} />;
}

const slots = (name: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll(`[data-slot=address-check-${name}]`), (one) => one.textContent);

describe("AddressCheck", () => {
  it("asks which is right, with radios named by title and address", () => {
    render(<Check />);
    const group = screen.getByRole("radiogroup", { name: "Which address is right?" });
    const [one, other] = within(group).getAllByRole("radio");
    expect(one).toHaveAccessibleName("You typed Ana Reyes Kadeweg 63 1001 GV Amsterdam");
    expect(other).toHaveAccessibleName("The post knows Ana Reyes Kadeweg 63 1016 GV Amsterdam");
    // Nothing is chosen for them.
    for (const radio of [one, other]) expect(radio).not.toBeChecked();
  });

  it("marks what differs and says it in words", () => {
    render(<Check />);
    expect(slots("mark")).toEqual(["1001 GV", "1016 GV"]);
    expect(screen.getByRole("radio", { name: /The post knows/ })).toHaveAccessibleDescription(
      "Postcode: 1016 GV instead of 1001 GV.",
    );
    expect(screen.getByRole("radio", { name: /You typed/ })).not.toHaveAccessibleDescription();
  });

  it("gives the whole address with the choice, with the name that was typed", async () => {
    const onValueChange = vi.fn();
    render(<Check onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("radio", { name: /The post knows/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(
      0,
      expect.objectContaining({
        name: "Ana Reyes",
        postalCode: "1016 GV",
      }),
    );
    await userEvent.click(screen.getByText("You typed"));
    expect(onValueChange).toHaveBeenLastCalledWith("entered", typed);
    expect(screen.getByRole("radio", { name: /You typed/ })).toBeChecked();
  });

  it("follows its value, and begins with its default", () => {
    const { rerender } = render(<Check value={0} />);
    expect(screen.getByRole("radio", { name: /The post knows/ })).toBeChecked();
    rerender(<Check value={null} />);
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
    rerender(<Check key="own" defaultValue="entered" />);
    expect(screen.getByRole("radio", { name: /You typed/ })).toBeChecked();
  });

  it("draws nothing without a difference that counts, and tells the form", () => {
    const { container, rerender } = render(
      <Check entered={{ ...typed, city: "AMSTERDAM", postalCode: "1016gv" }} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<Check ignore={() => true} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Check key="form" verdict="same" name="address" />);
    expect(container.querySelector("input")).toHaveValue("entered");
  });

  it("takes three suggestions at most, and is content when one is what was typed", () => {
    const streets = ["Kadeweg 61", "Kadeweg 65", "Kadeweg 67", "Herengracht 1"];
    const suggested = streets.map((line1) => ({ ...typed, line1 }));
    const { container, rerender } = render(<Check suggested={suggested} />);
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    // Each differs in its own way, so the typed one has no marks.
    expect(slots("mark")).toEqual(["61", "65", "67"]);
    expect(slots("difference")[0]).toContain("House number: 61 instead of 63");
    rerender(<Check suggested={[...suggested.slice(0, 2), typed]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("leads back to the form, if there is a way", async () => {
    const onEdit = vi.fn();
    const { rerender } = render(<Check />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<Check onEdit={onEdit} />);
    await userEvent.click(screen.getByRole("button", { name: "Change it" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it("takes the focus to its question only when asked to", () => {
    const { rerender } = render(<Check />);
    expect(document.body).toHaveFocus();
    rerender(<Check key="focus" autoFocus />);
    expect(screen.getByRole("heading", { level: 3 })).toHaveFocus();
  });

  it("sends the choice with a form", async () => {
    const { container } = render(
      <form>
        <Check name="address" />
      </form>,
    );
    const data = () => new FormData(container.querySelector("form") ?? undefined).get("address");
    expect(data()).toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: /The post knows/ }));
    expect(data()).toBe("0");
    container.querySelector("form")?.reset();
    await waitFor(() => expect(data()).toBeNull());
    expect(screen.getByRole("radio", { name: /The post knows/ })).not.toBeChecked();
  });

  it("asks again for another address, and not for the one it gave itself", async () => {
    const { rerender } = render(<Check />);
    const post = () => screen.getByRole("radio", { name: /The post knows/ });
    await userEvent.click(post());
    // The same words in a new object are no new question.
    rerender(<Check entered={{ ...typed }} suggested={{ ...known }} />);
    expect(post()).toBeChecked();
    rerender(<Check entered={{ ...typed, line1: "Lindeplein 7" }} />);
    expect(post()).not.toBeChecked();
  });
});

describe("an incomplete address", () => {
  it("asks one question, and adds only what was missing", async () => {
    const onValueChange = vi.fn();
    const part = { suggested: undefined, missing: ["line2"] as const, onValueChange };
    const { rerender } = render(<Check {...part} />);
    expect(screen.getByRole("group", { name: "Is there a flat number?" })).toBeInTheDocument();
    const use = screen.getByRole("button", { name: "Use this address" });
    expect(use).toHaveAttribute("aria-disabled", "true");
    await userEvent.type(screen.getByRole("textbox", { name: "Flat number" }), "4 B");
    // It shows at once where that goes.
    expect(slots("line")).toEqual(["Ana Reyes", "Kadeweg 63", "4 B", "1001 GV Amsterdam"]);
    await userEvent.click(use);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("entered", { ...typed, line2: "4 B" });
    expect(screen.getByRole("status")).toHaveTextContent("We use this address.");
    // The page keeps the whole address from now on.
    rerender(<Check {...part} entered={{ ...typed, line2: "4 B" }} />);
    expect(screen.getByRole("status")).toHaveTextContent("We use this address.");
    // What is typed after that hasn't been taken yet.
    await userEvent.type(screen.getByRole("textbox"), "x");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("holds a form back until it is answered, and leads to what is missing", async () => {
    const onFormSubmit = vi.fn();
    const { container } = render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="answer">
          <Check suggested={undefined} missing={["line2"]} name="address" required />
          <FieldError match="valueMissing">Say whether there is a flat.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const send = screen.getByRole("button", { name: "Send" });
    await userEvent.click(send);
    const flat = screen.getByRole("textbox", { name: "Flat number" });
    await waitFor(() => expect(flat).toHaveFocus());
    expect(flat).toHaveAccessibleDescription("Say whether there is a flat.");
    // What is typed is no answer yet, and never goes out as one.
    await userEvent.type(flat, "4 B");
    const sent = () => [...new FormData(container.querySelector("form") ?? undefined)];
    expect(sent()).toEqual([["address.line2", "4 B"]]);
    await userEvent.click(screen.getByRole("button", { name: "Use this address" }));
    expect(sent()).toEqual([
      ["address.line2", "4 B"],
      ["answer", "entered"],
    ]);
    await userEvent.click(send);
    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({
      answer: "entered",
      "address.line2": "4 B",
    });
  });

  it("can be kept as it was typed", async () => {
    const onValueChange = vi.fn();
    render(<Check missing={["line2", "postalCode"]} onValueChange={onValueChange} />);
    // What is there already can be corrected.
    expect(screen.getByRole("textbox", { name: "Postcode" })).toHaveValue("1001 GV");
    await userEvent.type(screen.getByRole("textbox", { name: "Flat number" }), "4");
    await userEvent.click(screen.getByRole("button", { name: "Use the address I typed" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("entered", typed);
    expect(screen.getByRole("textbox", { name: "Flat number" })).toHaveValue("");
  });
});

describe("an unknown address", () => {
  it("can be used anyway, or changed", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <Check suggested={[]} name="address" onValueChange={onValueChange} onEdit={() => {}} />
      </form>,
    );
    const group = screen.getByRole("group", { name: "The post doesn't know this address" });
    expect(group).toHaveAccessibleDescription(/New houses/);
    expect(screen.getByRole("button", { name: "Change it" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Use it anyway" }));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("entered", typed);
    expect(new FormData(container.querySelector("form") ?? undefined).get("address")).toBe(
      "entered",
    );
    expect(screen.getByRole("status")).toHaveTextContent("We use this address.");
  });
});
