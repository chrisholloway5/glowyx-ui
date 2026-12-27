import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import {
  ErrorSummary,
  type ErrorSummaryError,
  ErrorSummaryList,
  type ErrorSummaryProps,
  ErrorSummaryTitle,
} from "./error-summary.js";
import { Field, FieldError, FieldItem, FieldLabel, Fieldset, FieldsetLegend } from "./field.js";
import { Form } from "./form.js";
import { FieldMark } from "./form-layout.js";
import { Input } from "./input.js";
import { NumberField } from "./number-field.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";

function TextField({ name, label, error }: { name: string; label: ReactNode; error?: string }) {
  return (
    <Field name={name}>
      <FieldLabel>{label}</FieldLabel>
      <Input required />
      <FieldError>{error}</FieldError>
    </Field>
  );
}

function SignUp({
  children,
  onFormSubmit = () => {},
  ...props
}: ErrorSummaryProps & { onFormSubmit?: () => void }) {
  return (
    <Form aria-label="Sign up" onFormSubmit={onFormSubmit}>
      <ErrorSummary {...props} />
      <TextField name="name" label="Name" error="Enter your name." />
      <TextField
        name="email"
        label={
          <>
            Email: <FieldMark kind="required" />
          </>
        }
        error="Enter your email."
      />
      {children as ReactNode}
      <Button type="submit">Send</Button>
      <Button type="reset">Reset</Button>
    </Form>
  );
}

function Late() {
  const [isBusiness, setBusiness] = useState(false);
  return (
    <Form>
      <ErrorSummary />
      {isBusiness && <TextField name="company" label="Company" error="Enter a company." />}
      <TextField name="name" label="Name" error="Enter your name." />
      <Button onClick={() => setBusiness(true)}>Business</Button>
      <Button type="submit">Send</Button>
    </Form>
  );
}

function Server({ reply }: { reply: ErrorSummaryError[] }) {
  const [errors, setErrors] = useState<ErrorSummaryError[]>([]);
  const byName = Object.fromEntries(
    errors.flatMap(({ name, message }) => (name ? [[name, message]] : [])),
  );
  return (
    <Form
      errors={byName}
      onFormSubmit={async () => {
        await new Promise((done) => setTimeout(done, 20));
        setErrors([...reply]);
      }}
    >
      <ErrorSummary errors={errors} />
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input defaultValue="ada@example.com" />
        <FieldError />
      </Field>
      <Button type="submit">Send</Button>
    </Form>
  );
}

function Conditional() {
  const [errors, setErrors] = useState<ErrorSummaryError[]>();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setErrors([{ name: "city", message: "Enter a city." }]);
      }}
    >
      {errors && <ErrorSummary errors={errors} />}
      <label>
        City <input name="city" />
      </label>
      <button type="submit">Send</button>
    </form>
  );
}

/** Empties its password as the errors come, and says two things about it. */
function Refusing() {
  const [errors, setErrors] = useState<ErrorSummaryError[]>([]);
  const [password, setPassword] = useState("abc");
  return (
    <Form
      onFormSubmit={async () => {
        await Promise.resolve();
        setPassword("");
        setErrors([
          { name: "seats", message: "Too many." },
          { name: "password", message: "Too short." },
          { name: "password", message: "Add a digit." },
        ]);
      }}
    >
      <ErrorSummary errors={errors} />
      <Field name="seats">
        <FieldLabel>Seats</FieldLabel>
        <NumberField defaultValue={3} />
      </Field>
      <Field name="password">
        <FieldLabel>Password</FieldLabel>
        <Input value={password} onValueChange={setPassword} />
      </Field>
      <Button type="submit">Send</Button>
    </Form>
  );
}

/** What is typed into one field makes the other one wrong. */
function Pair() {
  const [first, setFirst] = useState("");
  return (
    <Form onFormSubmit={() => {}}>
      <ErrorSummary data-testid="summary" />
      <Field name="first">
        <FieldLabel>First</FieldLabel>
        <Input value={first} onValueChange={setFirst} />
      </Field>
      <Field name="second" invalid={first.length > 1}>
        <FieldLabel>Second</FieldLabel>
        <Input />
        <FieldError>Has to match.</FieldError>
      </Field>
      <Button type="submit">Send</Button>
    </Form>
  );
}

const send = () => userEvent.click(screen.getByRole("button", { name: "Send" }));
const summary = () => screen.findByRole("group", { name: /^Check th/ });
const lines = (element: HTMLElement) =>
  within(element)
    .getAllByRole("listitem")
    .map((line) => line.textContent);
const nameField = () => screen.getByRole("textbox", { name: "Name" });
const emailField = () => screen.getByRole("textbox", { name: /Email/ });

describe("ErrorSummary in a Form", () => {
  it("isn't there until a submit fails, then has the page's words and the focus", async () => {
    const { container } = render(<SignUp />);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    await send();
    const box = await summary();
    expect(lines(box)).toEqual(["Name: Enter your name.", "Email: Enter your email."]);
    await waitFor(() => expect(box).toHaveFocus());
    expect(within(box).getByRole("link", { name: /Name/ })).toHaveAttribute(
      "href",
      `#${nameField().id}`,
    );
    await expectNoA11yViolations(container);
  });

  it("works the same in StrictMode", async () => {
    render(<SignUp />, { wrapper: StrictMode });
    await send();
    expect(lines(await summary())).toHaveLength(2);
    await waitFor(async () => expect(await summary()).toHaveFocus());
  });

  it("goes to the control from a link", async () => {
    render(<SignUp />);
    await send();
    await userEvent.click(within(await summary()).getByRole("link", { name: /Email/ }));
    expect(emailField()).toHaveFocus();
  });

  it("drops an entry once its field is right, and adds none while somebody types", async () => {
    render(<SignUp />);
    await send();
    const box = await summary();
    await userEvent.type(nameField(), "Ada");
    expect(nameField()).toHaveFocus();
    // One error is a sentence.
    expect(within(box).queryByRole("list")).not.toBeInTheDocument();
    expect(box).toHaveTextContent("Check this answerEmail: Enter your email.");
    await userEvent.type(emailField(), "a");
    expect(box).not.toBeVisible();
    await userEvent.clear(emailField());
    expect(emailField()).toHaveAttribute("aria-invalid", "true");
    expect(box).not.toBeVisible();
  });

  it("keeps every entry until the next submit without live", async () => {
    render(<SignUp live={false} />);
    await send();
    const box = await summary();
    await userEvent.type(nameField(), "Ada");
    expect(lines(box)).toEqual(["Name: Enter your name.", "Email: Enter your email."]);
    await send();
    expect(box).toHaveTextContent("Check this answerEmail: Enter your email.");
  });

  it("takes the focus again after a second submit that fails", async () => {
    render(<SignUp />);
    await send();
    const box = await summary();
    await waitFor(() => expect(box).toHaveFocus());
    await send();
    await waitFor(() => expect(box).toHaveFocus());
  });

  it("goes when the form is sent, and when it is reset", async () => {
    const onFormSubmit = vi.fn();
    render(<SignUp onFormSubmit={onFormSubmit} />);
    await send();
    const box = await summary();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(box).not.toBeVisible());
    await userEvent.type(nameField(), "Ada");
    await userEvent.type(emailField(), "ada@example.com");
    await send();
    expect(onFormSubmit).toHaveBeenCalled();
    expect(box).not.toBeVisible();
  });

  it("leaves the focus to the field when you say so", async () => {
    for (const focus of ["field", "none"] as const) {
      const { unmount } = render(<SignUp focus={focus} />);
      await send();
      await summary();
      await act(() => new Promise((done) => setTimeout(done, 50)));
      expect(nameField()).toHaveFocus();
      unmount();
    }
  });

  it("leaves the focus where somebody types after a submit that was right", async () => {
    render(<Pair />);
    await send();
    await userEvent.type(screen.getByRole("textbox", { name: "First" }), "abcd");
    expect(screen.getByRole("textbox", { name: "First" })).toHaveValue("abcd");
    expect(screen.getByRole("textbox", { name: "Second" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByTestId("summary")).not.toBeVisible();
    await send();
    expect(await summary()).toHaveTextContent("Second: Has to match.");
  });

  it("goes to a field in a closed tab when it is the first", async () => {
    const complaints = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Form>
        <ErrorSummary focus="field" />
        <Tabs defaultValue="one">
          <TabsList aria-label="Parts">
            <TabsTrigger value="one">One</TabsTrigger>
            <TabsTrigger value="two">Two</TabsTrigger>
          </TabsList>
          <TabsContent value="one">Nothing to fill in</TabsContent>
          <TabsContent value="two" keepMounted>
            <TextField name="street" label="Street" error="Enter a street." />
          </TabsContent>
        </Tabs>
        <Button type="submit">Send</Button>
      </Form>,
    );
    await send();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Street" })).toHaveFocus());
    expect(complaints).not.toHaveBeenCalled();
    complaints.mockRestore();
  });

  it("keeps the order of the page, whenever a field came", async () => {
    render(<Late />);
    await userEvent.click(screen.getByRole("button", { name: "Business" }));
    await send();
    expect(lines(await summary())).toEqual(["Company: Enter a company.", "Name: Enter your name."]);
  });

  it("leads to the first option of a group, and calls it by its legend", async () => {
    render(
      <Form>
        <ErrorSummary />
        <Field name="plan">
          <Fieldset render={<RadioGroup required />}>
            <FieldsetLegend>Plan</FieldsetLegend>
            {["Starter", "Team"].map((plan) => (
              <FieldItem key={plan}>
                <FieldLabel>
                  <RadioGroupItem value={plan} /> {plan}
                </FieldLabel>
              </FieldItem>
            ))}
          </Fieldset>
          <FieldError>Choose a plan.</FieldError>
        </Field>
        <Field name="terms">
          <FieldLabel>
            <Checkbox required /> I agree to the terms
          </FieldLabel>
          <FieldError>Agree to the terms.</FieldError>
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    await send();
    const box = await summary();
    expect(lines(box)).toEqual(["Plan: Choose a plan.", "Agree to the terms."]);
    await userEvent.click(within(box).getByRole("link", { name: /Plan/ }));
    expect(screen.getByRole("radio", { name: "Starter" })).toHaveFocus();
    await userEvent.click(within(box).getByRole("link", { name: /terms/ }));
    expect(screen.getByRole("checkbox")).toHaveFocus();
  });

  it("opens what hides a field: a section, a tab, a details", async () => {
    render(
      <Form>
        <ErrorSummary />
        <TextField name="name" label="Name" error="Enter your name." />
        <Accordion>
          <AccordionItem value="more">
            <AccordionTrigger>More</AccordionTrigger>
            <AccordionContent>
              <TextField name="phone" label="Phone" error="Enter a phone." />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <Tabs defaultValue="one">
          <TabsList aria-label="Parts">
            <TabsTrigger value="one">One</TabsTrigger>
            <TabsTrigger value="two">Two</TabsTrigger>
          </TabsList>
          <TabsContent value="one">Nothing to fill in</TabsContent>
          <TabsContent value="two" keepMounted>
            <TextField name="street" label="Street" error="Enter a street." />
          </TabsContent>
        </Tabs>
        <details>
          <summary>Notes</summary>
          <TextField name="note" label="Note" error="Enter a note." />
        </details>
        <Button type="submit">Send</Button>
      </Form>,
    );
    await send();
    const box = await summary();
    expect(lines(box)).toHaveLength(4);
    for (const label of ["Phone", "Street", "Note"]) {
      await userEvent.click(within(box).getByRole("link", { name: new RegExp(label) }));
      const control = screen.getByRole("textbox", { name: label });
      expect(control).toBeVisible();
      expect(control).toHaveFocus();
    }
  });
});

describe("errors of your own", () => {
  it("shows a server's messages when they come, first those that belong to no field", async () => {
    render(
      <Server
        reply={[
          { name: "email", message: "This email has an account." },
          { message: "This link has expired." },
          { name: "gone", label: "Voucher", message: "Not known." },
        ]}
      />,
    );
    await send();
    const box = await summary();
    expect(lines(box)).toEqual([
      "This link has expired.",
      "Voucher: Not known.",
      "Email: This email has an account.",
    ]);
    expect(within(box).getAllByRole("link")).toHaveLength(1);
    // Form moves the focus to the field after the errors have come.
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(box).toHaveFocus();
    await userEvent.type(screen.getByRole("textbox"), "x");
    await waitFor(() => expect(lines(box)).toHaveLength(2));
  });

  it("takes the focus again when the same reply comes a second time", async () => {
    render(<Server reply={[{ message: "This link has expired." }]} />);
    await send();
    const box = await summary();
    await waitFor(() => expect(box).toHaveFocus());
    act(() => screen.getByRole("textbox").focus());
    await act(() => new Promise((done) => setTimeout(done, 250)));
    await send();
    await waitFor(() => expect(box).toHaveFocus());
  });

  it("joins what is said about one control, and drops it once it has another value", async () => {
    render(<Refusing />);
    await send();
    const box = await summary();
    expect(lines(box)).toEqual(["Seats: Too many.", "Password: Too short. Add a digit."]);
    // These buttons change the value without an event of the input.
    await userEvent.click(screen.getByRole("button", { name: /decrease/i }));
    await waitFor(() => expect(box).toHaveTextContent(/answerPassword: Too short/));
  });

  it("keeps what a server says while the field only writes its value again, as with React 18", async () => {
    render(<Server reply={[{ name: "email", message: "This email has an account." }]} />);
    await send();
    const box = await summary();
    const field = emailField();
    await act(async () => field.setAttribute("value", field.getAttribute("value") ?? ""));
    expect(box).toHaveTextContent("Email: This email has an account.");
    await act(async () => field.setAttribute("value", "grace@example.com"));
    await waitFor(() => expect(box).not.toBeVisible());
  });

  it("shows them from the start without taking the focus, on a server too", () => {
    const errors = [{ label: "Email", message: "Enter an address.", href: "/apply/1#email" }];
    expect(renderToString(<ErrorSummary errors={errors} />)).toContain("/apply/1#email");
    render(
      <>
        <input aria-label="Search" />
        <ErrorSummary errors={errors} />
      </>,
    );
    expect(screen.getByRole("group")).not.toHaveFocus();
    expect(screen.getByRole("link", { name: "Email: Enter an address." })).toHaveAttribute(
      "href",
      "/apply/1#email",
    );
  });

  it("takes the focus when it is put into a form somebody has just sent", async () => {
    render(<Conditional />);
    await send();
    const box = await summary();
    expect(box).toHaveFocus();
    // A form without our Fields: the name finds the control and its label.
    await userEvent.click(within(box).getByRole("link", { name: "City: Enter a city." }));
    expect(screen.getByRole("textbox", { name: "City" })).toHaveFocus();
    await userEvent.type(screen.getByRole("textbox"), "Porto");
    await waitFor(() => expect(box).not.toBeVisible());
  });

  it("finds its form by id from outside it", async () => {
    render(
      <>
        <ErrorSummary form="order" />
        <Form id="order">
          <TextField name="name" label="Name" error="Enter your name." />
          <Button type="submit">Send</Button>
        </Form>
      </>,
    );
    await send();
    expect(await summary()).toHaveTextContent("Name: Enter your name.");
  });
});

describe("the parts", () => {
  const errors = ["One", "Two", "Three"].map((message) => ({ message }));

  it("shows at most max entries and says how many more there are", () => {
    const { rerender } = render(<ErrorSummary errors={errors} max={2} />);
    expect(lines(screen.getByRole("group"))).toEqual(["One", "Two", "And 1 more"]);
    rerender(<ErrorSummary errors={errors} max={1} moreLabel={(n) => `und ${n} weitere`} />);
    expect(lines(screen.getByRole("group"))).toEqual(["One", "und 2 weitere"]);
  });

  it("draws your own title, words and entries", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <ErrorSummary
        ref={ref}
        className="p-8"
        errors={errors}
        title={(count) => `${count} Fehler`}
        renderMessage={({ message }) => message.toUpperCase()}
      />,
    );
    const box = screen.getByRole("group", { name: "3 Fehler" });
    expect(box).toBe(ref.current);
    expect(box).toHaveClass("p-8");
    expect(lines(box)).toEqual(["ONE", "TWO", "THREE"]);
    await expectNoA11yViolations(container);
  });

  it("puts no colon after a label that is a question", () => {
    const errors = [
      { label: "Where to?", message: "Enter a town." },
      { label: "Name", message: "Enter your name." },
    ];
    render(<ErrorSummary errors={errors} />);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Where to? Enter a town.",
      "Name: Enter your name.",
    ]);
  });

  it("composes from its parts", () => {
    render(
      <ErrorSummary errors={errors}>
        <ErrorSummaryTitle id="mine" render={<h2 />}>
          Not sent yet
        </ErrorSummaryTitle>
        <ErrorSummaryList>
          {({ message }, link) => <em>{link ? "link" : `${message}!`}</em>}
        </ErrorSummaryList>
      </ErrorSummary>,
    );
    const box = screen.getByRole("group", { name: "Not sent yet" });
    expect(box).toHaveAttribute("aria-labelledby", "mine");
    expect(lines(box)).toEqual(["One!", "Two!", "Three!"]);
  });

  it("says where a part belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ErrorSummaryTitle />)).toThrow("inside an <ErrorSummary>");
    vi.restoreAllMocks();
  });
});
