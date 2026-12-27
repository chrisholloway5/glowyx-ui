import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AddOnGroup,
  type AddOnGroupProps,
  AddOnOption,
  AddOnPicker,
  type AddOnPickerActions,
  type AddOnPickerProps,
} from "./add-on-picker.js";
import { Form } from "./form.js";

const box = (name: string) => screen.getByRole("checkbox", { name: new RegExp(`^${name}`) });
const radio = (name: string) => screen.getByRole("radio", { name: new RegExp(`^${name}`) });
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`)?.textContent;

type Group = Partial<Omit<AddOnGroupProps, "ref">>;

function Extras(props: Group) {
  return (
    <AddOnGroup name="extras" label="Extras" {...props}>
      <AddOnOption value="olives" label="Olives" price="0.10" />
      <AddOnOption value="feta" label="Feta" price="0.20" />
      <AddOnOption value="ham" label="Ham" price="2.00" />
      <AddOnOption value="anchovies" label="Anchovies" price="1.50" disabled reason="Sold out" />
    </AddOnGroup>
  );
}

function draw(group: Group = {}, props: Omit<AddOnPickerProps, "ref"> = {}) {
  const onValueChange = vi.fn();
  render(
    <AddOnPicker currency="EUR" locale="en-IE" onValueChange={onValueChange} {...props}>
      {Extras(group)}
    </AddOnPicker>,
  );
  return { onValueChange, last: () => onValueChange.mock.lastCall };
}

const Drink = () => (
  <AddOnGroup name="drink" label="Drink" max={1}>
    <AddOnOption value="water" label="Water" />
    <AddOnOption value="latte" label="Latte" price="3.00">
      <AddOnGroup name="size" label="Size" min={1} max={1}>
        <AddOnOption value="small" label="Small" />
        <AddOnOption value="large" label="Large" price="0.50" />
      </AddOnGroup>
    </AddOnOption>
  </AddOnGroup>
);

const Mine = () => <AddOnOption value="mine" label="Mine" price={1} />;

function Owner({ children = Extras({}) }: { children?: ReactNode }) {
  const [value, setValue] = useState({});
  return (
    <>
      <button type="button" onClick={() => setValue({})}>
        Clear
      </button>
      <AddOnPicker currency="EUR" value={value} onValueChange={setValue}>
        {children}
      </AddOnPicker>
    </>
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("several", () => {
  it("adds up exactly, and says whether the rule is met", async () => {
    const { last } = draw({ min: 2 });
    await userEvent.click(screen.getByText("Olives"));
    expect(last()).toEqual([
      { extras: { olives: 1 } },
      { valid: false, extra: "0.10", event: expect.any(Event) },
    ]);
    await userEvent.click(box("Feta"));
    expect(last()).toEqual([
      { extras: { olives: 1, feta: 1 } },
      { valid: true, extra: "0.30", event: expect.any(Event) },
    ]);
  });

  it("says the rule before, and how far it is met after", async () => {
    draw({ max: 2 });
    expect(slot("add-on-group-rule")).toBe("Up to 2");
    await userEvent.click(box("Olives"));
    expect(slot("add-on-group-rule")).toBe("1 of 2 chosen");
    expect(screen.getByRole("group")).toHaveAccessibleName("Extras 1 of 2 chosen");
  });

  it("says so at the limit and changes nothing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { onValueChange } = draw(
      { max: 1, type: "multiple" },
      { defaultValue: { extras: { ham: 1 } } },
    );
    expect(box("Olives")).not.toHaveAttribute("aria-disabled");
    await userEvent.click(box("Olives"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box("Olives")).not.toBeChecked();
    expect(slot("add-on-refusal")).toBe("Up to 1: take one out first");
    act(() => vi.advanceTimersByTime(400));
    expect(slot("announcer")).toBe("Up to 1: take one out first");
    await userEvent.click(box("Ham"));
    expect(slot("add-on-refusal")).toBeUndefined();
  });

  it("names each by its price, and says why one can't be had", () => {
    render(
      <AddOnPicker currency="EUR" locale="en-IE">
        <AddOnGroup name="x" label="X">
          <AddOnOption value="a" label="Extra cheese" price="1.50" detail="From Gouda" />
          <AddOnOption value="b" label="No cheese" price={-1} />
          <AddOnOption value="c" label="Ham" disabled reason="Sold out" />
        </AddOnGroup>
      </AddOnPicker>,
    );
    expect(box("Extra")).toHaveAccessibleName("Extra cheese, plus €1.50");
    expect(box("Extra")).toHaveAccessibleDescription("From Gouda");
    expect(box("No")).toHaveAccessibleName("No cheese, minus €1.00");
    expect(screen.getByText("+€1.50")).toBeVisible();
    expect(screen.getByText("-€1.00")).toBeVisible();
    expect(box("Ham")).toHaveAttribute("aria-disabled", "true");
    expect(box("Ham")).toHaveAccessibleDescription("Sold out");
  });

  it("follows a value that its owner keeps", async () => {
    render(<Owner />);
    await userEvent.click(box("Ham"));
    expect(box("Ham")).toBeChecked();
    await userEvent.click(screen.getByText("Clear"));
    expect(box("Ham")).not.toBeChecked();
  });
});

describe("one", () => {
  it("has a None row when it is optional, which takes it back", async () => {
    const { last } = draw({ max: 1 });
    expect(radio("None")).toBeChecked();
    await userEvent.click(radio("Olives"));
    await userEvent.click(radio("Ham"));
    expect(last()?.[0]).toEqual({ extras: { ham: 1 } });
    await userEvent.click(radio("None"));
    expect(last()).toEqual([{}, { valid: true, extra: "0.00", event: expect.any(Event) }]);
  });

  it("has none when one has to be chosen", () => {
    draw({ min: 1, max: 1 });
    expect(screen.queryByRole("radio", { name: "None" })).toBeNull();
    expect(screen.getByRole("radiogroup")).toHaveAccessibleName("Extras Choose 1");
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
  });
});

describe("included", () => {
  it("frees the dearest, and works it out again after one is taken out", async () => {
    const { last } = draw({ included: 1 });
    expect(slot("add-on-group-included")).toBe("The dearest one is included");
    await userEvent.click(box("Olives"));
    expect(last()?.[1].extra).toBe("0.00");
    expect(box("Olives")).toHaveAccessibleDescription("Included");
    await userEvent.click(box("Ham"));
    expect(last()?.[1].extra).toBe("0.10");
    expect(box("Olives")).not.toHaveAccessibleDescription();
    expect(box("Ham")).toHaveAccessibleDescription("Included");
    await userEvent.click(box("Ham"));
    expect(last()?.[1].extra).toBe("0.00");
  });

  it("knows what is free on the server", () => {
    const page = renderToString(
      <AddOnPicker currency="EUR" defaultValue={{ extras: { ham: 1 } }}>
        {Extras({ included: 1 })}
      </AddOnPicker>,
    );
    expect(page).toContain("add-on-free");
  });
});

describe("amounts", () => {
  const plus = (name: string) =>
    screen.getByRole("button", { name: new RegExp(`^(Add|Increase).*${name}`) });

  it("count towards the limit, and say so at it", async () => {
    const { last, onValueChange } = draw({ type: "amounts", max: 3 });
    await userEvent.click(plus("Olives"));
    await userEvent.click(plus("Olives"));
    await userEvent.click(plus("Ham"));
    expect(last()).toEqual([
      { extras: { olives: 2, ham: 1 } },
      { valid: true, extra: "2.20", event: expect.any(Event) },
    ]);
    await userEvent.click(plus("Feta"));
    expect(onValueChange).toHaveBeenCalledTimes(3);
    expect(slot("add-on-refusal")).toBe("Up to 3: take one out first");
  });

  it("stop at the most of one option", async () => {
    render(
      <AddOnPicker currency="EUR">
        <AddOnGroup name="sauces" label="Sauces" type="amounts">
          <AddOnOption value="garlic" label="Garlic" max={2} />
        </AddOnGroup>
      </AddOnPicker>,
    );
    for (let press = 0; press < 3; press++) await userEvent.click(plus("Garlic"));
    expect(screen.getByRole("group", { name: "Quantity, Garlic" })).toHaveTextContent("2");
    expect(slot("add-on-refusal")).toBe("No more than 2 of this");
  });
});

it("gives each control an id of its own", () => {
  const { container } = render(
    <AddOnPicker currency="EUR" defaultValue={{ sauces: { garlic: 1, chilli: 1 } }}>
      <AddOnGroup name="sauces" label="Sauces" type="amounts">
        <AddOnOption value="garlic" label="Garlic" />
        <AddOnOption value="chilli" label="Chilli" />
      </AddOnGroup>
      <Drink />
      {Extras({})}
    </AddOnPicker>,
  );
  const ids = [...container.querySelectorAll("[id]")].map(({ id }) => id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

describe("a group in an option", () => {
  it("opens with it, leaves the value with it, and comes back as it was", async () => {
    const onValueChange = vi.fn();
    render(
      <AddOnPicker currency="EUR" onValueChange={onValueChange}>
        <Drink />
      </AddOnPicker>,
    );
    expect(screen.queryByRole("radio", { name: /^Large/ })).toBeNull();
    await userEvent.click(radio("Latte"));
    expect(onValueChange.mock.lastCall?.[1].valid).toBe(false);
    await userEvent.click(radio("Large"));
    expect(onValueChange.mock.lastCall).toEqual([
      { drink: { latte: 1 }, size: { large: 1 } },
      { valid: true, extra: "3.50", event: expect.any(Event) },
    ]);
    await userEvent.click(radio("Water"));
    expect(onValueChange.mock.lastCall).toEqual([
      { drink: { water: 1 } },
      { valid: true, extra: "0.00", event: expect.any(Event) },
    ]);
    await userEvent.click(radio("Latte"));
    expect(radio("Large")).toBeChecked();
    expect(onValueChange.mock.lastCall?.[1].extra).toBe("3.50");
  });
});

describe("validate", () => {
  it("marks every group that lacks something and focuses the first", async () => {
    const actions = createRef<AddOnPickerActions>();
    render(
      <AddOnPicker currency="EUR" actionsRef={actions}>
        <AddOnGroup name="base" label="Base" min={1} max={1}>
          <AddOnOption value="thin" label="Thin" disabled />
          <AddOnOption value="thick" label="Thick" />
        </AddOnGroup>
        <Extras />
        <AddOnGroup name="sides" label="Sides" min={2}>
          <AddOnOption value="chips" label="Chips" />
          <AddOnOption value="salad" label="Salad" />
        </AddOnGroup>
      </AddOnPicker>,
    );
    const errors = () =>
      [...document.querySelectorAll("[data-slot=add-on-group-error]")].map((el) => el.textContent);
    expect(errors()).toEqual([]);
    act(() => expect(actions.current?.validate()).toBe(false));
    expect(errors()).toEqual(["Error: Choose 1", "Error: Choose 2"]);
    expect(radio("Thick")).toHaveFocus();
    expect(radio("Thick")).toHaveAccessibleDescription(/^Error: ?Choose 1$/);
    expect(screen.getByRole("group", { name: /Sides/ })).toHaveAccessibleDescription(
      /^Error: ?Choose 2$/,
    );
    await userEvent.click(radio("Thick"));
    await userEvent.click(box("Chips"));
    expect(errors()).toEqual(["Error: Choose 1 more"]);
    await userEvent.click(box("Salad"));
    expect(errors()).toEqual([]);
    act(() => expect(actions.current?.validate()).toBe(true));
  });
});

describe("in a form", () => {
  it("isn't sent while something is missing, sends each one, and goes back on a reset", async () => {
    const sent = vi.fn();
    render(
      <Form
        aria-label="Order"
        onSubmit={(event) => {
          event.preventDefault();
          sent(new FormData(event.currentTarget).getAll("extras"));
        }}
      >
        <AddOnPicker currency="EUR">{Extras({ min: 2, type: "amounts" })}</AddOnPicker>
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    const add = () => screen.getByRole("button", { name: /^(Add|Increase quantity of) Olives/ });
    await userEvent.click(add());
    await userEvent.click(screen.getByText("Send"));
    expect(sent).not.toHaveBeenCalled();
    expect(slot("add-on-group-error")).toBe("Error: Choose 1 more");
    await userEvent.click(add());
    expect(slot("add-on-group-error")).toBeUndefined();
    await userEvent.click(screen.getByText("Send"));
    expect(sent).toHaveBeenCalledWith(["olives", "olives"]);
    await userEvent.click(screen.getByText("Reset"));
    await vi.waitFor(() => expect(slot("add-on-group-rule")).toBe("Choose at least 2"));
  });

  it("shows what a server says about a group", () => {
    render(
      <Form aria-label="Order" errors={{ extras: "Ham has just sold out." }}>
        <AddOnPicker currency="EUR" defaultValue={{ extras: { ham: 1 } }}>
          {Extras({})}
        </AddOnPicker>
      </Form>,
    );
    expect(screen.getByText("Ham has just sold out.")).toBeVisible();
  });
});

it("gives every control an id of its own", () => {
  const { container } = render(
    <AddOnPicker currency="EUR">
      <Extras />
      <Drink />
    </AddOnPicker>,
  );
  const ids = Array.from(container.querySelectorAll("[id]"), ({ id }) => id);
  expect(ids.filter((id, at) => ids.indexOf(id) !== at)).toEqual([]);
});

it("finds options in components of their own", async () => {
  const onValueChange = vi.fn();
  render(
    <AddOnPicker currency="EUR" onValueChange={onValueChange}>
      <AddOnGroup name="g" label="G">
        <Mine />
      </AddOnGroup>
    </AddOnPicker>,
  );
  await userEvent.click(box("Mine"));
  expect(onValueChange.mock.lastCall?.[1].extra).toBe("1.00");
});

it("heeds a rule that changes", async () => {
  const { rerender } = render(<AddOnPicker currency="EUR">{Extras({ max: 2 })}</AddOnPicker>);
  await userEvent.click(box("Ham"));
  rerender(<AddOnPicker currency="EUR">{Extras({ type: "multiple", max: 1 })}</AddOnPicker>);
  expect(box("Ham")).toBeChecked();
  await userEvent.click(box("Olives"));
  expect(box("Olives")).not.toBeChecked();
});

it("warns of a name that is there twice", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  render(
    <AddOnPicker currency="EUR">
      {Extras({})}
      {Extras({})}
    </AddOnPicker>,
  );
  const said = warn.mock.calls.map(([text]) => text).join("\n");
  expect(said).toContain('two groups of an AddOnPicker have the name "extras"');
});

it("warns when more is asked for than there is", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  draw({ min: 4 });
  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0]?.[0]).toContain("asks for 4, and no more than 3 can be chosen");
});

it("takes everything out of use when it is disabled", () => {
  draw({}, { disabled: true });
  for (const each of within(screen.getByRole("group")).getAllByRole("checkbox")) {
    expect(each).toHaveAttribute("aria-disabled", "true");
  }
});

it("passes axe", async () => {
  const { container } = render(
    <AddOnPicker currency="EUR" defaultValue={{ drink: { latte: 1 }, more: { olives: 1 } }}>
      <Drink />
      {Extras({ name: "more", layout: "chips" })}
      {Extras({ name: "amounts", type: "amounts", included: 1 })}
    </AddOnPicker>,
  );
  await expectNoA11yViolations(container);
});

it("takes the words of the steppers", () => {
  draw({ type: "amounts", max: 2 }, { quantityLabels: { add: (name) => `${name} hinzufügen` } });
  expect(screen.getByRole("button", { name: "Olives hinzufügen" })).toBeInTheDocument();
});

it("shows no old refusal at an option that is chosen after all", async () => {
  draw({ max: 1, type: "multiple" }, { defaultValue: { extras: { ham: 1 } } });
  await userEvent.click(box("Olives"));
  await userEvent.click(box("Ham"));
  await userEvent.click(box("Olives"));
  expect(box("Olives")).toBeChecked();
  expect(slot("add-on-refusal")).toBeUndefined();
});

it("starts afresh when its owner puts in another value", async () => {
  render(
    <Owner>
      <Drink />
    </Owner>,
  );
  await userEvent.click(radio("Latte"));
  await userEvent.click(radio("Large"));
  await userEvent.click(screen.getByText("Clear"));
  await userEvent.click(radio("Latte"));
  expect(radio("Large")).not.toBeChecked();
});

it("marks nothing in a group that opens after all was well", async () => {
  const actions = createRef<AddOnPickerActions>();
  render(
    <AddOnPicker currency="EUR" actionsRef={actions}>
      <Drink />
    </AddOnPicker>,
  );
  act(() => expect(actions.current?.validate()).toBe(true));
  await userEvent.click(radio("Latte"));
  expect(slot("add-on-group-error")).toBeUndefined();
  act(() => expect(actions.current?.validate()).toBe(false));
  expect(slot("add-on-group-error")).toBe("Error: Choose 1");
});
