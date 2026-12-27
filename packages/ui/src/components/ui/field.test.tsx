import { Form } from "@base-ui/react/form";
import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactElement, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { Checkbox, CheckboxGroup } from "./checkbox.js";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
} from "./field.js";
import { Input } from "./input.js";
import { NumberField } from "./number-field.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { Select, SelectTrigger, SelectValue } from "./select.js";
import { Slider } from "./slider.js";
import { Switch } from "./switch.js";

describe("Field", () => {
  it("names its control with FieldLabel and describes it with FieldDescription", () => {
    render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input type="email" />
        <FieldDescription>We send receipts here.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
      "We send receipts here.",
    );
  });

  it("shows FieldError and marks the control invalid when the field is invalid", () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldError>Enter an email address.</FieldError>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(expect.stringContaining("Enter an email address."));
  });

  it.each([undefined, null, false, ""])(
    "shows what Form says beside a message that is %j",
    (own) => {
      render(
        <Form errors={{ email: "This address is taken." }}>
          <Field name="email" invalid={!!own}>
            <FieldLabel>Email</FieldLabel>
            <Input />
            <FieldError>{own}</FieldError>
          </Field>
        </Form>,
      );
      expect(screen.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
        "This address is taken.",
      );
    },
  );

  it("an explicit match wins over the Field's invalid", () => {
    render(
      <Field invalid>
        <FieldLabel>Name</FieldLabel>
        <Input />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>,
    );
    expect(screen.queryByText("Enter your name.")).toBeNull();
  });

  it("shows a constraint's FieldError once the control loses focus", async () => {
    render(
      <Field validationMode="onBlur">
        <FieldLabel>Name</FieldLabel>
        <Input required />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>,
    );
    expect(screen.queryByText("Enter your name.")).toBeNull();
    // Base UI reports valueMissing only once the value has changed, so type and clear it.
    const input = screen.getByRole("textbox", { name: "Name" });
    await userEvent.type(input, "a");
    await userEvent.clear(input);
    await userEvent.tab();
    expect(await screen.findByText("Enter your name.")).toBeVisible();
  });

  const given = (value: unknown) => (String(value ?? "") ? null : "Answer this.");
  it.each<[string, ReactElement]>([
    [
      "a CheckboxGroup, checked by validate",
      <Field key="1" name="topics" validate={given}>
        <CheckboxGroup aria-label="Topics">
          <Checkbox aria-label="News" value="news" />
        </CheckboxGroup>
        <FieldError />
      </Field>,
    ],
    [
      "a RadioGroup, checked by validate at each change",
      <Field key="2" name="plan" validate={given} validationMode="onChange">
        <RadioGroup aria-label="Plan">
          <RadioGroupItem aria-label="Pro" value="pro" />
        </RadioGroup>
        <FieldError />
      </Field>,
    ],
    [
      "a CheckboxGroup with a required option",
      <Field key="3" name="terms">
        <CheckboxGroup aria-label="Terms">
          <Checkbox aria-label="Agree" value="agree" required />
        </CheckboxGroup>
        <FieldError>Answer this.</FieldError>
      </Field>,
    ],
    [
      "a RadioGroup with a required option",
      <Field key="4" name="plan">
        <RadioGroup aria-label="Plan">
          <RadioGroupItem aria-label="Pro" value="pro" required />
        </RadioGroup>
        <FieldError>Answer this.</FieldError>
      </Field>,
    ],
  ])("shows no error on %s, when its form resets after a save", async (_, field) => {
    const { container } = render(
      <Form>
        {field}
        <button type="submit">Save</button>
      </Form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    form.addEventListener("submit", (event) => event.preventDefault());
    const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));
    const option = () => screen.getByLabelText(/News|Pro|Agree/, { selector: "[role]" });
    await userEvent.click(option());
    await save();
    await act(async () => form.reset());
    expect(option()).not.toBeChecked();
    expect(screen.queryByText("Answer this.")).toBeNull();
    // An answer that is needed is still asked for.
    await save();
    expect(screen.getByText("Answer this.")).toBeInTheDocument();
  });

  it("disables its control and marks its label when disabled", () => {
    render(
      <Field disabled>
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    expect(screen.getByText("Name")).toHaveAttribute("data-disabled");
  });

  it("names a Fieldset by its FieldsetLegend", () => {
    render(
      <Fieldset>
        <FieldsetLegend>Shipping address</FieldsetLegend>
        <Input aria-label="Street" />
      </Fieldset>,
    );
    expect(screen.getByRole("group", { name: "Shipping address" })).toBeInTheDocument();
  });

  // The docs say so on the Field page and in the rows of these four.
  it("passes a disabled Fieldset on to the Checkbox, Radio Group, Switch and Slider in a Field", () => {
    render(
      <Fieldset disabled>
        <Field>
          <Checkbox aria-label="Agree" />
        </Field>
        <Field>
          <Switch aria-label="Notify" />
        </Field>
        <Field>
          <RadioGroup aria-label="Plan">
            <RadioGroupItem aria-label="Pro" value="pro" />
          </RadioGroup>
        </Field>
        <Field>
          <Slider aria-label="Volume" data-testid="volume" />
        </Field>
      </Fieldset>,
    );
    expect(screen.getByRole("checkbox")).toHaveAttribute("data-disabled");
    expect(screen.getByRole("switch")).toHaveAttribute("data-disabled");
    expect(screen.getByRole("radio")).toHaveAttribute("data-disabled");
    expect(screen.getByTestId("volume")).toHaveAttribute("data-disabled");
  });

  it("merges className last and forwards ref on Field and Fieldset", () => {
    const fieldRef = createRef<HTMLDivElement>();
    const fieldsetRef = createRef<HTMLFieldSetElement>();
    render(
      <>
        <Field ref={fieldRef} className="gap-4" data-testid="field">
          <FieldLabel>Name</FieldLabel>
          <Input />
        </Field>
        <Fieldset ref={fieldsetRef} className="gap-6" data-testid="fieldset">
          <FieldsetLegend>Group</FieldsetLegend>
        </Fieldset>
      </>,
    );
    const field = screen.getByTestId("field");
    const fieldset = screen.getByTestId("fieldset");
    expect(fieldRef.current).toBe(field);
    expect(fieldsetRef.current).toBe(fieldset);
    expect(field).toHaveClass(holdHiddenInputs, "gap-4");
    expect(field.className).not.toMatch(/(^|\s)gap-1\.5(\s|$)/);
    expect(fieldset).toHaveClass(holdHiddenInputs, "gap-6");
    expect(fieldset.className).not.toMatch(/(^|\s)gap-3(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(
      <Fieldset data-testid="fieldset">
        <FieldsetLegend data-testid="legend">Details</FieldsetLegend>
        <Field invalid data-testid="field">
          <FieldLabel data-testid="label">Name</FieldLabel>
          <Input />
          <FieldDescription data-testid="description">Shown on your profile.</FieldDescription>
          <FieldError match data-testid="error">
            Enter your name.
          </FieldError>
        </Field>
        <Field>
          <FieldItem data-testid="item">
            <FieldLabel>
              <input type="checkbox" /> Daily
            </FieldLabel>
          </FieldItem>
        </Field>
      </Fieldset>,
    );
    for (const [id, slot] of [
      ["fieldset", "fieldset"],
      ["legend", "fieldset-legend"],
      ["field", "field"],
      ["label", "field-label"],
      ["description", "field-description"],
      ["error", "field-error"],
      ["item", "field-item"],
    ] as const) {
      expect(screen.getByTestId(id), id).toHaveAttribute("data-slot", slot);
    }
  });

  it("lets a padding on a FieldItem's description win over its indent", () => {
    render(
      <Field>
        <FieldItem>
          <FieldLabel>
            <input type="checkbox" /> Daily
          </FieldLabel>
          <FieldDescription className="ps-2">At eight.</FieldDescription>
        </FieldItem>
      </Field>,
    );
    expect(screen.getByText("At eight.").className.match(/(^|\s)ps-\S+/g)).toEqual([" ps-2"]);
  });

  it("reads a FieldItem's description after a Switch that names it, together with the error", () => {
    render(
      <Field invalid>
        <FieldItem>
          <FieldLabel>
            <Switch aria-describedby="wifi-hint" /> Wi-Fi
          </FieldLabel>
          <FieldDescription id="wifi-hint">Joins known networks.</FieldDescription>
        </FieldItem>
        <FieldError>Turn it on first.</FieldError>
      </Field>,
    );
    expect(screen.getByRole("switch", { name: "Wi-Fi" })).toHaveAccessibleDescription(
      "Joins known networks. Turn it on first.",
    );
  });

  it("takes a list in a FieldDescription rendered as a div", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Field>
        <FieldLabel>Password</FieldLabel>
        <Input />
        <FieldDescription render={<div />}>
          <ul>
            <li>Eight characters</li>
          </ul>
        </FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Eight characters");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input type="email" />
          <FieldDescription>We send receipts here.</FieldDescription>
        </Field>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations (valid, invalid, disabled, fieldset)", async () => {
    const { container } = render(
      <div>
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input type="email" />
          <FieldDescription>We send receipts here.</FieldDescription>
        </Field>
        <Field invalid>
          <FieldLabel>Username</FieldLabel>
          <Input />
          <FieldError match>Use letters only.</FieldError>
        </Field>
        <Field disabled>
          <FieldLabel>Nickname</FieldLabel>
          <Input />
        </Field>
        <Fieldset>
          <FieldsetLegend>Shipping address</FieldsetLegend>
          <Input aria-label="Street" />
        </Fieldset>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe("Field with several controls", () => {
  const warn = vi.fn();
  beforeEach(() => {
    warn.mockReset();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  /** What it says in development, once the controls have told Base UI of themselves. */
  const says = async (node: ReactNode, rerender?: (node: ReactNode) => void) => {
    const tree = <StrictMode>{node}</StrictMode>;
    if (rerender) rerender(tree);
    else rerender = render(tree).rerender;
    await act(async () => {});
    return { said: warn.mock.calls.map(([message]) => String(message)), rerender };
  };
  const advice =
    "Give each control a Field of its own, and put each option of a RadioGroup or CheckboxGroup in a FieldItem.";

  it("says once in development that a control is sent under another's name", async () => {
    const draw = (more: boolean) => (
      <Field>
        <FieldItem>
          <FieldLabel>
            <Checkbox name="news" /> News
          </FieldLabel>
        </FieldItem>
        <FieldItem>
          <FieldLabel>
            <Checkbox name="offers" /> Offers
          </FieldLabel>
        </FieldItem>
        {more && <Checkbox name="events" aria-label="Events" />}
      </Field>
    );
    const { said, rerender } = await says(draw(false));
    expect(said).toEqual([
      `Glowyx UI: a Field has one name and one label, for one control. In this one, "news" is sent under the name "offers". ${advice}`,
    ]);
    expect((await says(draw(false), rerender)).said).toHaveLength(1);
    expect((await says(draw(true), rerender)).said).toHaveLength(1);
  });

  it("says it of a control that comes later", async () => {
    const draw = (more: boolean) => (
      <Field>
        <Checkbox name="other" aria-label="Something else" />
        {more && <Input name="what" aria-label="What else" />}
      </Field>
    );
    const { said, rerender } = await says(draw(false));
    expect(said).toEqual([]);
    const later = await says(draw(true), rerender);
    expect(later.said).toEqual([expect.stringContaining('"other" is sent under the name "what"')]);
  });

  it("says it of a control without a name before one that has one", async () => {
    const { said } = await says(
      <Field>
        <Input aria-label="Find a topic" />
        <Checkbox name="offers" aria-label="Offers" />
      </Field>,
    );
    expect(said).toEqual([
      expect.stringContaining('a control without a name is sent under the name "offers"'),
    ]);
  });

  it.each<[string, ReactElement]>([
    [
      "boxes without a name",
      <Field key="1">
        <FieldLabel>
          <Checkbox /> News
        </FieldLabel>
        <FieldLabel>
          <Checkbox /> Offers
        </FieldLabel>
      </Field>,
    ],
    [
      "a box beside the control of a named Field",
      <Field key="2" name="email">
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldLabel>
          <Checkbox name="keep" /> Offers
        </FieldLabel>
      </Field>,
    ],
    [
      "inputs after their labels",
      <Field key="3">
        <FieldLabel>First name</FieldLabel>
        <Input />
        <FieldLabel>Offers</FieldLabel>
        <Input />
      </Field>,
    ],
    [
      "options without a FieldItem",
      <Field key="4" name="topic">
        <RadioGroup>
          <FieldLabel>
            <RadioGroupItem value="news" /> News
          </FieldLabel>
          <FieldLabel>
            <RadioGroupItem value="offers" /> Offers
          </FieldLabel>
        </RadioGroup>
      </Field>,
    ],
    [
      "options of a CheckboxGroup without a FieldItem",
      <Field key="5" name="topics">
        <CheckboxGroup>
          <FieldLabel>
            <Checkbox value="news" /> News
          </FieldLabel>
          <FieldLabel>
            <Checkbox value="offers" /> Offers
          </FieldLabel>
        </CheckboxGroup>
      </Field>,
    ],
  ])("says that a label names another control too: %s", async (_, field) => {
    const { said } = await says(field);
    expect(said).toEqual([
      `Glowyx UI: a Field has one name and one label, for one control. In this one, the label "Offers" names another control too. ${advice}`,
    ]);
  });

  it("says it of each Field that is wrong, and not of the one around it", async () => {
    const boxes = (first: string, second: string) => (
      <Field>
        <Checkbox name={first} aria-label={first} />
        <Checkbox name={second} aria-label={second} />
      </Field>
    );
    const { said } = await says(
      <Field name="all">
        <FieldLabel>All</FieldLabel>
        <Input />
        {boxes("a", "b")}
        {boxes("c", "d")}
      </Field>,
    );
    expect(said).toEqual([
      expect.stringContaining('"a" is sent under the name "b"'),
      expect.stringContaining('"c" is sent under the name "d"'),
    ]);
  });

  it("says nothing of a Field for each control and a FieldItem for each option", async () => {
    const options = (kind: "box" | "radio") =>
      ["news", "offers"].map((value) => (
        <FieldItem key={value}>
          <FieldLabel>
            {kind === "box" ? <Checkbox value={value} /> : <RadioGroupItem value={value} />} {value}
          </FieldLabel>
        </FieldItem>
      ));
    const draw = (name: string) => (
      <>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input name="own" />
        </Field>
        <Field>
          <FieldLabel>
            <Checkbox name={name} uncheckedValue="no" /> News
          </FieldLabel>
        </Field>
        <Field>
          <FieldLabel>
            <Switch name="wifi" uncheckedValue="no" /> Wi-Fi
          </FieldLabel>
        </Field>
        <Field>
          <FieldLabel>Amount</FieldLabel>
          <NumberField name="amount" />
        </Field>
        <Field>
          <FieldLabel>Country</FieldLabel>
          <Select name="country" items={{ nl: "Netherlands" }}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Price</FieldLabel>
          <Slider name="price" defaultValue={[10, 20]} />
        </Field>
        <Field>
          <FieldLabel>Topics</FieldLabel>
          <CheckboxGroup>{options("box")}</CheckboxGroup>
        </Field>
        <Field>
          <Fieldset render={<RadioGroup name={name} />}>
            <FieldsetLegend>Topic</FieldsetLegend>
            {options("radio")}
          </Fieldset>
        </Field>
      </>
    );
    const { said, rerender } = await says(draw("news"));
    expect(said).toEqual([]);
    // One control that changes its name is still one.
    expect((await says(draw("letters"), rerender)).said).toEqual([]);
  });

  it("says nothing of a second control without a name or label, or of two labels for one", async () => {
    const draw = (more: boolean) => (
      <>
        <Field name="email">
          <FieldLabel htmlFor="native">Note</FieldLabel>
          <textarea id="native" />
          <FieldLabel>Email</FieldLabel>
          <Input />
          <Checkbox aria-label="Show it" />
        </Field>
        <Field>
          <Input name="street" aria-label="Street" />
          {more && <Checkbox aria-label="Show it" />}
        </Field>
        <Field name="city">
          <FieldLabel>City</FieldLabel>
          <Input />
          <FieldLabel>Where you live</FieldLabel>
        </Field>
      </>
    );
    const { said, rerender } = await says(draw(false));
    expect(said).toEqual([]);
    expect((await says(draw(true), rerender)).said).toEqual([]);
  });

  it("says nothing in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { said } = await says(
      <Field>
        <Checkbox name="news" aria-label="News" />
        <Checkbox name="offers" aria-label="Offers" />
      </Field>,
    );
    expect(said).toEqual([]);
  });
});
