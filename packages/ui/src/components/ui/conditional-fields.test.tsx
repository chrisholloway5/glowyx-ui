import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { ConditionalFields, type ConditionalFieldsProps } from "./conditional-fields.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";

/** The transitions of the first paint are over, so that a change counts as one. */
const settle = () => act(() => new Promise((done) => setTimeout(done, 40)));

function Contact(props: Partial<ConditionalFieldsProps>) {
  const [by, setBy] = useState("email");
  return (
    <>
      <Field name="by">
        <RadioGroup value={by} onValueChange={(next) => setBy(next as string)} aria-label="By">
          <RadioGroupItem value="email" aria-label="Email" />
          <RadioGroupItem value="phone" aria-label="Phone" />
        </RadioGroup>
      </Field>
      <ConditionalFields {...(props as { when: boolean })} when={by === "phone"}>
        <Field name="phone">
          <FieldLabel>Number</FieldLabel>
          <Input required />
          <FieldError />
        </Field>
      </ConditionalFields>
    </>
  );
}

function FromServer() {
  const [errors, setErrors] = useState({});
  return (
    <Form
      errors={errors}
      onSubmit={(event) => {
        event.preventDefault();
        setErrors({ phone: "We need a number in your country." });
      }}
    >
      <Contact />
      <Button type="submit">Send</Button>
    </Form>
  );
}

function AddNote() {
  const [more, setMore] = useState(false);
  return (
    <>
      <Button onClick={() => setMore(true)}>Add a note</Button>
      <ConditionalFields when={more} focusFirst>
        <Input aria-label="Note" />
      </ConditionalFields>
    </>
  );
}

const box = () =>
  document.querySelector("[data-slot=conditional-fields-panel]") as HTMLElement | null;
const number = () => screen.queryByRole("textbox", { name: "Number" });
const choose = (name: string) => userEvent.click(screen.getByRole("radio", { name }));
/** What the form sends. jsdom doesn't tell the page that it is about to. */
const entries = () => {
  const form = document.querySelector("form") as HTMLFormElement;
  const formData = new FormData(form);
  form.dispatchEvent(Object.assign(new Event("formdata"), { formData }));
  return [...formData].map(([name, value]) => `${name}=${value}`);
};

describe("ConditionalFields", () => {
  it("doesn't hold the form back for a question that isn't asked, and doesn't send it", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Contact />
        <Button type="submit">Send</Button>
      </Form>,
    );
    await settle();
    expect(number()).toBeNull();
    await userEvent.click(screen.getByText("Send"));
    expect(onFormSubmit).toHaveBeenCalledExactlyOnceWith({ by: "email" });
    expect(entries()).toEqual(["by=email"]);

    await choose("Phone");
    await userEvent.click(screen.getByText("Send"));
    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(number()).toBeInvalid();
    expect(number()).toHaveFocus();

    // Nor for an error it had before it was hidden.
    await choose("Email");
    await waitFor(() => expect(number()).toBeNull());
    await userEvent.click(screen.getByText("Send"));
    expect(onFormSubmit).toHaveBeenCalledTimes(2);
  });

  it("keeps what was typed, and says that there is more", async () => {
    render(<Contact />);
    await settle();
    const status = document.querySelector("[data-slot=announcer]");
    await choose("Phone");
    await userEvent.type(number() as HTMLElement, "123");
    await waitFor(() => expect(status).toHaveTextContent("More questions below"));
    await choose("Email");
    await waitFor(() => expect(box()).toHaveAttribute("hidden"));
    expect(status).toBeEmptyDOMElement();
    await choose("Phone");
    expect(number()).toHaveValue("123");
    // The focus stays on the radio button, whose arrow keys are still wanted.
    expect(screen.getByRole("radio", { name: "Phone" })).toHaveFocus();
    await expectNoA11yViolations(document.body);
  });

  it("starts again without keepValues", async () => {
    render(<Contact keepValues={false} />);
    await choose("Phone");
    await userEvent.type(number() as HTMLElement, "123");
    await choose("Email");
    await choose("Phone");
    expect(number()).toHaveValue("");
  });

  it("sends hidden answers when asked to, but not what is disabled by itself, and checks nothing", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <ConditionalFields when={false} submitHidden>
          <Field name="note">
            <Input aria-label="Note" defaultValue="Ring twice" />
          </Field>
          <Field name="floor">
            <Input aria-label="Floor" required />
          </Field>
          <input name="off" defaultValue="x" disabled />
          <output name="sum">12</output>
          <input name="tick" type="checkbox" defaultChecked />
          <input name="untick" type="checkbox" />
          <ConditionalFields when={false}>
            <input name="deeper" defaultValue="x" />
          </ConditionalFields>
        </ConditionalFields>
        <Button type="submit">Send</Button>
      </Form>,
    );
    expect(entries()).toEqual(["note=Ring twice", "floor=", "tick=on"]);
    await userEvent.click(screen.getByText("Send"));
    expect(onFormSubmit).toHaveBeenCalledExactlyOnceWith({ note: "Ring twice", floor: "" });
  });

  it("shows a question that a server finds fault with, whatever the answer says", async () => {
    render(
      <StrictMode>
        <FromServer />
      </StrictMode>,
    );
    await settle();
    await userEvent.click(screen.getByText("Send"));
    await waitFor(() => expect(number()).toHaveFocus());
    expect(screen.getByText("We need a number in your country.")).toBeVisible();
    // It stays while it is mended, though the error goes with the first letter.
    await userEvent.type(number() as HTMLElement, "12");
    await waitFor(() => expect(screen.queryByText("We need a number in your country.")).toBeNull());
    expect(number()).toHaveValue("12");
    await choose("Phone");
    await choose("Email");
    await waitFor(() => expect(number()).toBeNull());
  });

  it("shows an error that the page came with, and leaves the focus alone", async () => {
    render(
      <Form errors={{ phone: "Too short" }}>
        <Contact />
      </Form>,
    );
    await settle();
    expect(number()).toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });

  it("moves into the first question after a button when asked to", async () => {
    render(<AddNote />);
    await settle();
    await userEvent.click(screen.getByText("Add a note"));
    await waitFor(() => expect(screen.getByRole("textbox")).toHaveFocus());
  });

  it("hands ref, className and the rest to the box around the questions", () => {
    const ref = createRef<HTMLFieldSetElement>();
    render(
      <ConditionalFields when ref={ref} className="gap-8" id="more" variant="plain">
        <Input aria-label="Note" />
      </ConditionalFields>,
    );
    expect(ref.current).toHaveClass("gap-8");
    expect(ref.current).toHaveAttribute("id", "more");
    expect(ref.current?.contains(screen.getByRole("textbox"))).toBe(true);
    expect(screen.queryByRole("group")).toBeNull();
  });
});

describe("ConditionalFields by the name of a control", () => {
  const shown = (text: string) => screen.queryByText(text)?.closest("[hidden]") === null;

  it("follows a RadioGroup, also back to its default after a reset", async () => {
    render(
      <Form>
        <Field name="by">
          <RadioGroup defaultValue="email" aria-label="By">
            <RadioGroupItem value="email" aria-label="Email" />
            <RadioGroupItem value="phone" aria-label="Phone" />
          </RadioGroup>
        </Field>
        <ConditionalFields name="by" is="phone">
          Number
        </ConditionalFields>
        <ConditionalFields name="by" is={["email", "post"]}>
          Address
        </ConditionalFields>
        <Button type="reset">Start again</Button>
      </Form>,
    );
    expect([shown("Number"), shown("Address")]).toEqual([false, true]);
    await choose("Phone");
    await waitFor(() => expect([shown("Number"), shown("Address")]).toEqual([true, false]));
    await userEvent.click(screen.getByText("Start again"));
    await waitFor(() => expect([shown("Number"), shown("Address")]).toEqual([false, true]));
  });

  it("follows a checkbox, a text, a select and a group with several answers", async () => {
    render(
      <form>
        <Checkbox name="other" aria-label="Other" />
        <input name="age" aria-label="Age" defaultValue="30" />
        <select name="land" aria-label="Country" defaultValue="de">
          <option value="de">Germany</option>
          <option value="ch">Switzerland</option>
        </select>
        <input type="checkbox" name="pets" value="cat" aria-label="Cat" />
        <input type="checkbox" name="pets" value="dog" aria-label="Dog" />
        <ConditionalFields name="other">Other address</ConditionalFields>
        <ConditionalFields name="age" is={(value) => value !== "" && Number(value) < 18}>
          Parents
        </ConditionalFields>
        <ConditionalFields name="land" is="ch">
          Canton
        </ConditionalFields>
        <ConditionalFields name="pets" is={(_, all) => all.length > 1}>
          Do they get on?
        </ConditionalFields>
      </form>,
    );
    const texts = ["Other address", "Parents", "Canton", "Do they get on?"];
    const now = () => texts.filter(shown);
    expect(now()).toEqual([]);
    await userEvent.click(screen.getByRole("checkbox", { name: "Other" }));
    fireEvent.change(screen.getByLabelText("Age"), { target: { value: "12" } });
    await userEvent.selectOptions(screen.getByLabelText("Country"), "ch");
    await userEvent.click(screen.getByLabelText("Cat"));
    await waitFor(() => expect(now()).toEqual(texts.slice(0, 3)));
    await userEvent.click(screen.getByLabelText("Dog"));
    await waitFor(() => expect(now()).toEqual(texts));
  });

  it("takes a question that is hidden itself for unanswered", async () => {
    render(
      <form>
        <input type="checkbox" name="first" aria-label="First" defaultChecked />
        <ConditionalFields name="first">
          <input type="checkbox" name="second" aria-label="Second" defaultChecked />
        </ConditionalFields>
        <ConditionalFields name="second">Deeper</ConditionalFields>
      </form>,
    );
    await waitFor(() => expect(shown("Deeper")).toBe(true));
    await userEvent.click(screen.getByLabelText("First"));
    await waitFor(() => expect(shown("Deeper")).toBe(false));
  });

  it("is on a server what defaultShown says", () => {
    const html = (defaultShown: boolean) =>
      renderToString(
        <ConditionalFields name="a" defaultShown={defaultShown}>
          More
        </ConditionalFields>,
      );
    expect(html(false)).toContain("hidden=");
    expect(html(true)).not.toContain("hidden=");
  });
});
