import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Checkbox } from "./checkbox.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import {
  useWizard,
  Wizard,
  WizardActions,
  WizardBack,
  WizardNext,
  WizardProgress,
  type WizardProps,
  WizardStep,
  type WizardStepEntry,
  type WizardStepProps,
  WizardSummary,
  WizardTitle,
} from "./wizard.js";

const steps: WizardStepEntry[] = [
  { value: "person", title: "You" },
  { value: "address", title: "Address" },
  { value: "check", title: "Check" },
];

const Text = ({
  name,
  label,
  required = false,
}: Record<"name" | "label", string> & { required?: boolean }) => (
  <Field name={name}>
    <FieldLabel>{label}</FieldLabel>
    <Input required={required} />
    <FieldError />
  </Field>
);

function Order({
  person,
  address,
  last = <p>Is it right?</p>,
  before,
  ...props
}: Partial<WizardProps> & {
  person?: Partial<WizardStepProps>;
  address?: Partial<WizardStepProps>;
  last?: ReactNode;
  before?: ReactNode;
}) {
  return (
    <Wizard steps={steps} {...props}>
      <WizardProgress />
      {before}
      <WizardStep value="person" {...person}>
        <WizardTitle />
        <Text name="name" label="Name" required />
        <Field name="news">
          <FieldLabel>
            <Checkbox /> News
          </FieldLabel>
        </Field>
        {person?.children}
      </WizardStep>
      <WizardStep value="address" {...address}>
        <WizardTitle />
        <Text name="street" label="Street" required />
        <Text name="zip" label="Postcode" />
        <input name="floor" aria-label="Floor" />
      </WizardStep>
      <WizardStep value="check">
        <WizardTitle />
        {last}
      </WizardStep>
      <WizardActions />
    </Wizard>
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const title = () => screen.getByRole("heading", { level: 2 });
const shown = () => document.querySelector("[data-slot=wizard-step][data-current]");
/** The progress shows its steps as buttons, each with its place, its name and how it stands. */
const progress = () => screen.getByRole("navigation", { name: "Progress" });

/** Types a name and goes to the address. */
async function toAddress(user = userEvent.setup()) {
  await user.type(screen.getByLabelText("Name"), "Anna");
  await user.click(button("Next"));
  expect(title()).toHaveTextContent("Address");
  return user;
}
async function toCheck(user = userEvent.setup()) {
  await toAddress(user);
  await user.type(screen.getByLabelText("Street"), "Main Street 1");
  await user.click(button("Next"));
  expect(title()).toHaveTextContent("Check");
  return user;
}

const draws = vi.fn();
function Draws() {
  useWizard();
  draws();
  return null;
}

/** An answer that comes when the test wants it. */
function later<Value>() {
  let give: (value: Value) => void = () => {};
  let refuse: (error: unknown) => void = () => {};
  const promise = new Promise<Value>((resolve, reject) => {
    give = resolve;
    refuse = reject;
  });
  return { promise, give, refuse };
}

beforeEach(() => {
  window.history.replaceState(null, "");
});

describe("Wizard", () => {
  it("shows the first step only, and leaves the focus where it is", () => {
    render(<Order />);
    expect(title()).toHaveTextContent("Step 1 of 3: You");
    expect(screen.queryByLabelText("Street")).toBeNull();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(document.body).toHaveFocus();
    expect(screen.getByRole("form", { name: "You" })).toBe(shown());
  });

  it("goes on only when the fields of the step are right", async () => {
    const user = userEvent.setup();
    render(<Order />);
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("You");
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    await toAddress(user);
  });

  it("checks what stands outside of a Field, too", async () => {
    const user = userEvent.setup();
    render(
      <Order person={{ children: <input name="age" type="number" required aria-label="Age" /> }} />,
    );
    await user.type(screen.getByLabelText("Name"), "Anna");
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("You");
    await user.type(screen.getByLabelText("Age"), "30");
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("Address");
  });

  it("goes to the next step with Enter in a field", async () => {
    const user = userEvent.setup();
    render(
      <Wizard steps={steps}>
        <WizardStep value="person">
          <WizardTitle />
          <input name="name" aria-label="Name" />
        </WizardStep>
        <WizardStep value="address">
          <WizardTitle />
        </WizardStep>
        <WizardActions />
      </Wizard>,
    );
    await user.type(screen.getByLabelText("Name"), "Anna{Enter}");
    expect(title()).toHaveTextContent("Address");
  });

  it("gives the focus to the title of the step people come to, which says how far they are", async () => {
    render(<Order />);
    const user = await toAddress();
    expect(title()).toHaveFocus();
    expect(title()).toHaveTextContent("Step 2 of 3: Address");
    await user.click(button("Back"));
    expect(title()).toHaveFocus();
    expect(title()).toHaveTextContent("Step 1 of 3: You");
  });

  it("gives it to the step itself where there is no title", async () => {
    const user = userEvent.setup();
    render(
      <Wizard steps={steps}>
        <WizardStep value="person">Hello</WizardStep>
        <WizardStep value="address">Where?</WizardStep>
        <WizardActions />
      </Wizard>,
    );
    await user.click(button("Next"));
    expect(screen.getByRole("form", { name: "Address" })).toHaveFocus();
  });

  it("goes back without a check, and keeps what was typed", async () => {
    const validate = vi.fn();
    render(<Order address={{ validate }} />);
    const user = await toAddress();
    await user.type(screen.getByLabelText("Postcode"), "1010");
    await user.click(button("Back"));
    expect(validate).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Name")).toHaveValue("Anna");
    // The empty street of the hidden step holds nobody up here.
    await user.click(button("Next"));
    expect(screen.getByLabelText("Postcode")).toHaveValue("1010");
    expect(screen.getByLabelText("Street")).not.toHaveAttribute("aria-invalid");
  });

  it("hands all answers to onComplete, by step and each of its type", async () => {
    const onComplete = vi.fn();
    render(<Order onComplete={onComplete} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("checkbox", { name: "News" }));
    await toAddress(user);
    await user.type(screen.getByLabelText("Street"), "Main Street 1");
    await user.type(screen.getByLabelText("Floor"), "3");
    await user.click(button("Next"));
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(button("Finish"));
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({
      person: { name: "Anna", news: true },
      address: { street: "Main Street 1", zip: "", floor: "3" },
      check: {},
    });
  });

  it("doesn't take the second press of a double click for the next step", async () => {
    const user = userEvent.setup();
    render(<Order />);
    await user.type(screen.getByLabelText("Name"), "Anna");
    await user.dblClick(button("Next"));
    expect(title()).toHaveTextContent("Address");
    expect(screen.getByLabelText("Street")).not.toHaveAttribute("aria-invalid");
  });

  it("tells onStepChange the step and all answers so far", async () => {
    const onStepChange = vi.fn();
    render(<Order onStepChange={onStepChange} />);
    const user = await toAddress();
    const person = { name: "Anna", news: false };
    expect(onStepChange).toHaveBeenLastCalledWith("address", { values: { person } });
    await user.type(screen.getByLabelText("Street"), "Main");
    await user.click(button("Back"));
    expect(onStepChange).toHaveBeenLastCalledWith("person", {
      values: { person, address: { street: "Main", zip: "", floor: "" } },
    });
  });

  it("stays where its owner holds it", async () => {
    const onStepChange = vi.fn();
    const { rerender } = render(<Order step="person" onStepChange={onStepChange} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name"), "Anna");
    await user.click(button("Next"));
    expect(onStepChange).toHaveBeenCalledOnce();
    expect(title()).toHaveTextContent("You");
    rerender(<Order step="address" onStepChange={onStepChange} />);
    expect(title()).toHaveTextContent("Address");
    expect(title()).toHaveFocus();
  });

  it("unmounts a step that doesn't stay, and hands its answers on all the same", async () => {
    const onComplete = vi.fn();
    render(<Order person={{ keepMounted: false }} onComplete={onComplete} />);
    const user = await toCheck();
    expect(document.querySelectorAll("[data-slot=wizard-step]")).toHaveLength(2);
    await user.click(button("Finish"));
    expect(onComplete.mock.calls[0]?.[0].person).toEqual({ name: "Anna", news: false });
  });

  it("leaves out a file input without a file", async () => {
    const onStepChange = vi.fn();
    render(
      <Order
        onStepChange={onStepChange}
        person={{ children: <input type="file" name="photo" aria-label="Photo" /> }}
      />,
    );
    await toAddress();
    expect(onStepChange.mock.calls[0]?.[1].values.person).not.toHaveProperty("photo");
  });

  it("draws nothing again while people type", async () => {
    const user = userEvent.setup();
    render(<Order before={<Draws />} />);
    draws.mockClear();
    await user.type(screen.getByLabelText("Name"), "Anna");
    expect(draws).not.toHaveBeenCalled();
  });
});

const kinds: WizardStepEntry[] = [
  { value: "kind", title: "Kind" },
  { value: "company", title: "Company", skip: ({ kind }) => kind?.kind !== "company" },
  { value: "address", title: "Address" },
];
const Kinds = (props: Partial<WizardProps>) => (
  <Wizard steps={kinds} {...props}>
    <WizardProgress />
    <WizardStep value="kind">
      <WizardTitle />
      <Field name="kind">
        <RadioGroup aria-label="Kind" defaultValue="person">
          <RadioGroupItem value="person" aria-label="Person" />
          <RadioGroupItem value="company" aria-label="Company" />
        </RadioGroup>
      </Field>
    </WizardStep>
    <WizardStep value="company">
      <WizardTitle />
      <Text name="tax" label="Tax number" required />
    </WizardStep>
    <WizardStep value="address">
      <WizardTitle />
      <Text name="street" label="Street" />
    </WizardStep>
    <WizardActions />
  </Wizard>
);

describe("Wizard's skipped steps", () => {
  const choose = (user: ReturnType<typeof userEvent.setup>, name: string) =>
    user.click(screen.getByRole("radio", { name }));

  it("neither counts nor hands on a step that is skipped, and brings it back as it was", async () => {
    const onComplete = vi.fn();
    const user = userEvent.setup();
    render(<Kinds onComplete={onComplete} />);
    expect(title()).toHaveTextContent("Step 1 of 2");
    await choose(user, "Company");
    // Still in the step that decides it.
    expect(title()).toHaveTextContent("Step 1 of 3");
    expect(within(progress()).getAllByRole("button")).toHaveLength(3);
    await user.click(button("Next"));
    await user.type(screen.getByLabelText("Tax number"), "123");
    await user.click(button("Back"));
    await choose(user, "Person");
    expect(title()).toHaveTextContent("Step 1 of 2");
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("Step 2 of 2: Address");
    await user.click(button("Finish"));
    expect(onComplete).toHaveBeenLastCalledWith({
      kind: { kind: "person" },
      address: { street: "" },
    });
    await user.click(button("Back"));
    await choose(user, "Company");
    await user.click(button("Next"));
    expect(screen.getByLabelText("Tax number")).toHaveValue("123");
  });

  it("calls the button by what it does while the answers still decide which step is the last", async () => {
    const user = userEvent.setup();
    render(<Kinds steps={kinds.slice(0, 2)} />);
    expect(button("Finish")).toBeInTheDocument();
    await choose(user, "Company");
    expect(button("Next")).toBeInTheDocument();
    await choose(user, "Person");
    expect(button("Finish")).toBeInTheDocument();
  });

  it("sends nothing with a button that says Next, when the steps go in the last moment", async () => {
    const onComplete = vi.fn();
    const outside = { isOut: false };
    const user = userEvent.setup();
    render(
      <Wizard
        steps={[
          { value: "one", title: "One" },
          { value: "two", title: "Two", skip: () => outside.isOut },
        ]}
        onComplete={onComplete}
      >
        <WizardStep value="one">1</WizardStep>
        <WizardStep value="two">2</WizardStep>
        <WizardNext />
      </Wizard>,
    );
    outside.isOut = true;
    await user.click(button("Next"));
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(button("Finish"));
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ one: {} });
  });

  it("goes to the step before when the current one is taken away", () => {
    const { rerender } = render(<Order defaultStep="address" />);
    rerender(
      <Order defaultStep="address" steps={steps.filter(({ value }) => value !== "address")} />,
    );
    expect(title()).toHaveTextContent("Step 1 of 2: You");
  });
});

describe("WizardStep's validate", () => {
  it("shows what is wrong at the fields, and gives the first one the focus", async () => {
    const validate = vi.fn(() => ({ zip: "We don't deliver there." }));
    render(<Order address={{ validate }} />);
    const user = await toAddress();
    await user.type(screen.getByLabelText("Street"), "Main");
    await user.click(button("Next"));
    expect(validate).toHaveBeenCalledExactlyOnceWith(
      { street: "Main", zip: "", floor: "" },
      {
        values: {
          person: { name: "Anna", news: false },
          address: { street: "Main", zip: "", floor: "" },
        },
        signal: expect.any(AbortSignal),
      },
    );
    expect(title()).toHaveTextContent("Address");
    expect(screen.getByText("We don't deliver there.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Postcode")).toHaveFocus());
    expect(
      within(progress()).getByRole("button", { name: /Address.*needs attention/ }),
    ).toBeVisible();
  });

  it("asks again at the next press, also when another field was changed", async () => {
    const validate = vi.fn(({ street }) => (street === "Main" ? { zip: "Wrong" } : undefined));
    render(<Order address={{ validate }} />);
    const user = await toAddress();
    await user.type(screen.getByLabelText("Street"), "Main");
    await user.click(button("Next"));
    expect(screen.getByText("Wrong")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Street"), " Street");
    expect(screen.getByText("Wrong")).toBeInTheDocument();
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("Check");
  });

  it("says what is wrong with the whole, or with what no field is there for, at the buttons", async () => {
    const validate = vi.fn();
    render(<Order address={{ validate }} />);
    const user = await toAddress();
    await user.type(screen.getByLabelText("Street"), "Main");
    validate.mockReturnValueOnce("We are closed.");
    await user.click(button("Next"));
    expect(screen.getByRole("alert")).toHaveTextContent("We are closed.");
    validate.mockReturnValueOnce({ captcha: "Try once more.", zip: "Wrong" });
    await user.click(button("Next"));
    expect(screen.getByRole("alert")).toHaveTextContent(/^Try once more.$/);
    await user.click(button("Next"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(title()).toHaveTextContent("Check");
  });

  it("goes on when a field is named without a word, as a check that finds nothing does", async () => {
    render(<Order person={{ validate: () => ({ name: undefined, news: [] }) }} />);
    await toAddress();
  });

  it("is busy while it waits, and a second press asks nothing", async () => {
    const answer = later<undefined>();
    const validate = vi.fn(() => answer.promise);
    render(<Order person={{ validate }} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name"), "Anna");
    const next = button("Next");
    await user.click(next);
    expect(next).toHaveAttribute("aria-busy", "true");
    expect(next).toHaveFocus();
    expect(within(progress()).getByRole("button", { name: /You.*loading/ })).toBeVisible();
    await user.click(next);
    fireEvent.submit(shown() as Element);
    expect(validate).toHaveBeenCalledOnce();
    await act(async () => answer.give(undefined));
    expect(title()).toHaveTextContent("Address");
    expect(next).not.toHaveAttribute("aria-busy");
  });

  it("drops a late answer when people have gone back, and tells the check so", async () => {
    const answer = later<{ zip: string } | undefined>();
    let signal: AbortSignal | undefined;
    render(
      <Order
        address={{
          validate: (_, details) => {
            signal = details.signal;
            return answer.promise;
          },
        }}
      />,
    );
    const user = await toAddress();
    await user.type(screen.getByLabelText("Street"), "Main");
    await user.click(button("Next"));
    await user.click(button("Back"));
    expect(signal?.aborted).toBe(true);
    expect(title()).toHaveTextContent("You");
    await act(async () => answer.give(undefined));
    expect(title()).toHaveTextContent("You");
    expect(button("Next")).not.toHaveAttribute("aria-busy");
  });

  it("asks again when somebody typed on while it was busy", async () => {
    const first = later<undefined>();
    const validate = vi.fn((_: unknown): Promise<undefined> | undefined => undefined);
    validate.mockReturnValueOnce(first.promise);
    render(<Order person={{ validate }} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name"), "Ann");
    await user.click(button("Next"));
    await user.type(screen.getByLabelText("Name"), "a");
    await act(async () => first.give(undefined));
    expect(validate.mock.calls.map(([values]) => (values as { name: string }).name)).toEqual([
      "Ann",
      "Anna",
    ]);
    expect(title()).toHaveTextContent("Address");
  });

  it("stays with a message when it fails, and hands the error on", async () => {
    const onError = vi.fn();
    const validate = vi.fn(async () => {
      throw new Error("No network");
    });
    const { rerender } = render(<Order person={{ validate }} onError={onError} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Name"), "Anna");
    await user.click(button("Next"));
    expect(await screen.findByRole("alert")).toHaveTextContent("What you entered is still here.");
    expect(onError).toHaveBeenCalledExactlyOnceWith(new Error("No network"));
    expect(title()).toHaveTextContent("You");

    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    rerender(<Order person={{ validate }} labels={{ failed: "Oh no" }} />);
    await user.click(button("Next"));
    expect(await screen.findByText("Oh no")).toBeInTheDocument();
    expect(logged).toHaveBeenCalledExactlyOnceWith(new Error("No network"));
    logged.mockRestore();
  });
});

describe("Wizard's onComplete", () => {
  it("is busy while it waits, and nobody goes back meanwhile", async () => {
    const answer = later<undefined>();
    const onComplete = vi.fn(() => answer.promise);
    render(<Order onComplete={onComplete} />);
    const user = await toCheck();
    await user.click(button("Finish"));
    expect(button("Finish")).toHaveAttribute("aria-busy", "true");
    expect(button("Back")).toBeDisabled();
    expect(within(progress()).getByRole("button", { name: /You/ })).toBeDisabled();
    await user.click(button("Finish"));
    await act(async () => answer.give(undefined));
    expect(onComplete).toHaveBeenCalledOnce();
    expect(button("Finish")).not.toHaveAttribute("aria-busy");
    expect(button("Back")).toBeEnabled();
  });

  it("shows what comes then in the place of the steps, with the focus", async () => {
    const onComplete = vi.fn((): unknown => "Not yet.");
    render(<Order onComplete={onComplete as WizardProps["onComplete"]} done={<p>Thank you</p>} />);
    const user = await toCheck();
    await user.click(button("Finish"));
    expect(title()).toHaveTextContent("Check");
    onComplete.mockReturnValueOnce(undefined);
    await user.click(button("Finish"));
    expect(screen.getByText("Thank you").parentElement).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
    expect(shown()).toBeNull();
  });

  it("is through when what it names has nothing wrong", async () => {
    const onComplete = () => ({ person: undefined, address: { zip: undefined, street: "" } });
    render(<Order onComplete={onComplete} done={<p>Thank you</p>} />);
    const user = await toCheck();
    await user.click(button("Finish"));
    expect(screen.getByText("Thank you")).toBeInTheDocument();
  });

  it("leads to the first step with something wrong, and to the field in it", async () => {
    render(
      <Order
        onComplete={async () => ({
          address: { zip: "We don't deliver there." },
          person: {},
        })}
      />,
    );
    const user = await toCheck();
    await user.click(button("Finish"));
    await waitFor(() => expect(title()).toHaveTextContent("Address"));
    expect(screen.getByLabelText("Postcode")).toHaveFocus();
    expect(screen.getByText("We don't deliver there.")).toBeInTheDocument();
    // It isn't done any more, so nobody jumps over it.
    expect(within(progress()).getByRole("button", { name: /Check/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.type(screen.getByLabelText("Postcode"), "1010");
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("Check");
  });

  it("says one sentence at the button, or what belongs to no step", async () => {
    const onComplete = vi.fn((): unknown => "Your card was declined.");
    render(<Order onComplete={onComplete as WizardProps["onComplete"]} />);
    const user = await toCheck();
    await user.click(button("Finish"));
    expect(screen.getByRole("alert")).toHaveTextContent("Your card was declined.");
    onComplete.mockReturnValueOnce({ payment: { card: "The card has expired." } });
    await user.click(button("Finish"));
    expect(screen.getByRole("alert")).toHaveTextContent(/^The card has expired.$/);
    expect(title()).toHaveTextContent("Check");
  });
});

describe("WizardProgress", () => {
  it("leads back to a step that is done, and forward only as far as all are", async () => {
    render(<Order />);
    const step = (name: RegExp) => within(progress()).getByRole("button", { name });
    expect(step(/Address/)).toHaveAttribute("aria-disabled", "true");
    const user = await toCheck();
    await user.click(step(/You/));
    expect(title()).toHaveTextContent("You");
    await user.click(step(/Check/));
    expect(title()).toHaveTextContent("Check");
    // On the way forward the step is checked.
    await user.click(step(/You/));
    await user.clear(screen.getByLabelText("Name"));
    await user.click(step(/Check/));
    expect(title()).toHaveTextContent("You");
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
  });

  it("doesn't count a step as done when it was changed and left without a check", async () => {
    render(<Order />);
    const user = await toCheck();
    const step = (name: RegExp) => within(progress()).getByRole("button", { name });
    await user.click(button("Back"));
    await user.clear(screen.getByLabelText("Street"));
    await user.click(button("Back"));
    expect(step(/Address/)).not.toHaveAccessibleName(/completed/);
    expect(step(/Check/)).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Next"));
    await user.type(screen.getByLabelText("Street"), "Main Street 1");
    await user.click(button("Back"));
    // As it was when it was right.
    expect(step(/Address/)).toHaveAccessibleName(/completed/);
  });

  it("lets people go as they like without linear, and leads to what is missing at the end", async () => {
    const onComplete = vi.fn();
    const user = userEvent.setup();
    render(<Order linear={false} onComplete={onComplete} />);
    const step = (name: RegExp) => within(progress()).getByRole("button", { name });
    await user.click(step(/Check/));
    expect(title()).toHaveTextContent("Check");
    await user.click(button("Finish"));
    expect(onComplete).not.toHaveBeenCalled();
    expect(title()).toHaveTextContent("You");
    await toAddress(user);
    await user.type(screen.getByLabelText("Street"), "Main");
    await user.click(button("Next"));
    await user.click(button("Finish"));
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("isn't there with one step, which isn't counted either", () => {
    render(<Order steps={steps.slice(0, 1)} />);
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(title()).toHaveTextContent(/^You$/);
    expect(button("Finish")).toBeInTheDocument();
  });

  it("draws nothing at all without a step", () => {
    render(<Order steps={[]} />);
    expect(document.querySelector("form")).toBeNull();
  });
});

describe("WizardSummary", () => {
  const summary = (
    <WizardSummary
      answers={{
        person: ({ name, news }) => ({ Name: name, News: news }),
        address: ({ street, zip }) => ({ Address: [street, "Vienna"], Postcode: zip }),
      }}
    />
  );

  it("shows the answers as they should be read, and leads to a step and straight back", async () => {
    render(<Order last={summary} />);
    const user = await toCheck();
    const values = Array.from(document.querySelectorAll("dl > *"), (pair) => pair.textContent);
    expect(values).toEqual([
      "NameAnna",
      "NewsNo",
      "AddressMain Street 1, Vienna",
      expect.stringContaining("Postcode"),
    ]);
    expect(screen.getAllByRole("heading", { level: 3 }).map((each) => each.textContent)).toEqual([
      "You",
      "Address",
    ]);
    await user.click(button("Change You"));
    expect(title()).toHaveTextContent("You");
    await user.type(screen.getByLabelText("Name"), " B.");
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("Check");
    expect(screen.getByText("Anna B.")).toBeInTheDocument();
    // From then on Next goes one step on, as always.
    await user.click(button("Back"));
    await user.click(button("Back"));
    await user.click(button("Next"));
    expect(title()).toHaveTextContent("Address");
  });
});

describe("Wizard's draft", () => {
  it("goes on where people left off, with their answers", async () => {
    const onComplete = vi.fn();
    render(
      <Order
        defaultStep="check"
        defaultValues={{ person: { name: "Anna" }, address: { street: "Main", zip: "" } }}
        onComplete={onComplete}
      />,
    );
    expect(title()).toHaveTextContent("Step 3 of 3: Check");
    expect(document.body).toHaveFocus();
    expect(within(progress()).getByRole("button", { name: /You.*completed/ })).toBeVisible();
    await userEvent.click(button("Finish"));
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({
      person: { name: "Anna" },
      address: { street: "Main", zip: "" },
      check: {},
    });
  });
});

describe("Wizard with history", () => {
  const back = async () => {
    const heard = new Promise((resolve) =>
      window.addEventListener("popstate", resolve, { once: true }),
    );
    await act(async () => {
      window.history.back();
      await heard;
    });
  };

  it("goes one step back with the browser's Back, and forward again", async () => {
    window.history.replaceState({ router: 1 }, "");
    render(<Order history />);
    await toCheck();
    expect(window.history.state).toMatchObject({ router: 1 });
    await back();
    expect(title()).toHaveTextContent("Address");
    await back();
    expect(title()).toHaveTextContent("You");
    const heard = new Promise((resolve) =>
      window.addEventListener("popstate", resolve, { once: true }),
    );
    await act(async () => {
      window.history.forward();
      await heard;
    });
    expect(title()).toHaveTextContent("Address");
  });

  it("uses up the entry with its own Back, so that the browser's leads out of the form", async () => {
    render(<Order history />);
    const user = await toAddress();
    const { length } = window.history;
    const heard = new Promise((resolve) =>
      window.addEventListener("popstate", resolve, { once: true }),
    );
    await user.click(button("Back"));
    await act(async () => void (await heard));
    expect(title()).toHaveTextContent("You");
    // The step it is at, and nothing that it came from.
    const kept = Object.values(window.history.state.glowyxWizard).filter(Boolean);
    expect(kept).toEqual(["person"]);
    await user.click(button("Next"));
    expect(window.history.length).toBe(length);
  });

  it("isn't misled by the entry of a visit before the page was loaded again", async () => {
    // Out of a server's page it has the same id each time.
    const load = () => {
      const container = document.createElement("div");
      container.innerHTML = renderToString(<Order history />);
      return render(<Order history />, {
        container: document.body.appendChild(container),
        hydrate: true,
      });
    };
    const { unmount } = load();
    await toCheck();
    unmount();
    load();
    await toAddress();
    await back();
    expect(title()).toHaveTextContent("You");
  });

  it("goes back in the one that went on last, where a page has two", async () => {
    render(
      <>
        <Order history person={{ className: "first" }} />
        <Order history />
      </>,
    );
    const user = userEvent.setup();
    const titles = () => screen.getAllByRole("heading", { level: 2 }).map((it) => it.textContent);
    for (const [i, name] of screen.getAllByLabelText("Name").entries()) {
      await user.type(name, "Anna");
      await user.click(screen.getAllByRole("button", { name: "Next" })[i] as HTMLElement);
    }
    expect(titles()).toEqual(["Step 2 of 3: Address", "Step 2 of 3: Address"]);
    await back();
    expect(titles()).toEqual(["Step 2 of 3: Address", "Step 1 of 3: You"]);
    await back();
    expect(titles()).toEqual(["Step 1 of 3: You", "Step 1 of 3: You"]);
  });

  it("says nothing of a step any more once it is through", async () => {
    const onStepChange = vi.fn();
    render(<Order history done={<p>Thank you</p>} onStepChange={onStepChange} />);
    const user = await toCheck();
    await user.click(button("Finish"));
    onStepChange.mockClear();
    await back();
    expect(onStepChange).not.toHaveBeenCalled();
    expect(screen.getByText("Thank you")).toBeInTheDocument();
  });

  it("leaves the history alone by default", async () => {
    render(<Order />);
    await toAddress();
    expect(window.history.state).toBeNull();
  });
});

const Own = () => {
  const { index, count, next, previous, goTo, values, pending, errors, message } = useWizard();
  return (
    <>
      <output>{JSON.stringify({ index, count, values, pending, errors, message })}</output>
      <button type="button" onClick={next}>
        On
      </button>
      <button type="button" onClick={previous}>
        Before
      </button>
      <button type="button" onClick={() => goTo("person")}>
        To you
      </button>
    </>
  );
};

describe("The parts of a Wizard", () => {
  it("give a part of your own the way on", async () => {
    const state = () => JSON.parse(screen.getByRole("status").textContent ?? "");
    const user = userEvent.setup();
    render(
      <Order
        before={<Own />}
        person={{ validate: ({ name }) => (name === "B" ? { name: "No" } : null) }}
      />,
    );
    expect(state()).toEqual({
      index: 0,
      count: 3,
      values: {},
      pending: false,
      errors: {},
      message: null,
    });
    await user.type(screen.getByLabelText("Name"), "B");
    await user.click(button("On"));
    expect(state().errors).toEqual({ name: "No" });
    await user.type(screen.getByLabelText("Name"), "en");
    await user.click(button("On"));
    expect(state()).toMatchObject({ index: 1, values: { person: { name: "Ben" } } });
    await user.click(button("Before"));
    expect(state().index).toBe(0);
    await user.click(button("On"));
    await user.click(button("To you"));
    expect(state().index).toBe(0);
  });

  it("take words of your own, and a handler that stops them", async () => {
    const user = userEvent.setup();
    render(
      <Wizard
        steps={steps}
        defaultStep="address"
        labels={{ next: "Weiter", position: (step, count) => `Schritt ${step} von ${count}` }}
      >
        <WizardProgress />
        <WizardStep value="address">
          <WizardTitle headingLevel={1}>Wohin?</WizardTitle>
        </WizardStep>
        <WizardStep value="unknown">Nobody sees this</WizardStep>
        <WizardActions>
          <WizardBack onClick={(event) => event.preventDefault()}>Zurück</WizardBack>
          <WizardNext />
        </WizardActions>
      </Wizard>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Schritt 2 von 3: Wohin?");
    expect(button("Weiter")).toBeInTheDocument();
    expect(screen.queryByText("Nobody sees this")).toBeNull();
    await user.click(button("Zurück"));
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("say so outside of a Wizard", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<WizardNext />)).toThrow(
      "Glowyx UI: WizardNext has to be inside a Wizard.",
    );
    logged.mockRestore();
  });

  it("merge className last and forward refs", () => {
    const root = createRef<HTMLDivElement>();
    const form = createRef<HTMLFormElement>();
    render(
      <Wizard steps={steps} ref={root} className="max-w-160 w-auto">
        <WizardProgress className="opacity-50" />
        <WizardStep value="person" ref={form} className="gap-2">
          <WizardTitle className="text-lg" />
        </WizardStep>
        <WizardActions className="border-0" />
      </Wizard>,
    );
    expect(root.current).toHaveClass("max-w-160", "w-auto");
    expect(root.current).not.toHaveClass("w-full");
    expect(form.current).toBe(shown());
    expect(form.current).toHaveClass("gap-2");
    expect(title()).toHaveClass("text-lg");
    expect(document.querySelector("[data-slot=wizard-progress]")).toHaveClass("opacity-50");
    expect(document.querySelector("[data-slot=wizard-actions]")).toHaveClass("border-0");
  });

  it("render on a server, with a form that goes nowhere before the scripts are there", () => {
    const html = renderToString(<Order layout="side" />);
    expect(html).toContain('method="dialog"');
    expect(html).toContain("You");
    expect(html).not.toContain("Street");
  });

  it("have no axe violations", async () => {
    render(
      <Order
        defaultStep="check"
        last={<WizardSummary answers={{ person: () => ({ Name: "Anna" }) }} />}
      />,
    );
    await expectNoA11yViolations(document.body);
  });
});
