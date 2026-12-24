import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { SubscriptionOptions, type SubscriptionOptionsProps } from "./subscription-options.js";

const regular = {
  price: "17.00",
  intervals: [
    { value: "2w", label: "other week" },
    { value: "1m", label: "month" },
  ],
  terms: "Pause or stop whenever you like.",
};
const Options = (props: Omit<SubscriptionOptionsProps, "ref">) => (
  <SubscriptionOptions
    currency="EUR"
    locale="en-IE"
    once={{ price: 20 }}
    regular={regular}
    {...props}
  />
);
const once = () => screen.getByRole("radio", { name: /^Once/ });
const often = () => screen.getByRole("radio", { name: /^Regularly/ });
const list = () => screen.getByRole("combobox", { name: "Every" });
/** Opens the list and takes an option, as the keys do. */
async function pick(option: string) {
  await userEvent.click(list());
  await userEvent.click(await screen.findByRole("option", { name: option }));
}

afterEach(() => vi.restoreAllMocks());

it("chooses nothing for people", () => {
  render(<Options />);
  expect(screen.getByRole("radiogroup", { name: "How to buy" })).toBeInTheDocument();
  for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
});

it("says price, rhythm and saving in the name, and the terms with it", () => {
  render(<Options />);
  expect(once()).toHaveAccessibleName("Once, €20.00");
  expect(often()).toHaveAccessibleName("Regularly, €17.00 every other week, save 15%");
  expect(often()).toHaveAccessibleDescription("Pause or stop whenever you like.");
});

describe("the saving", () => {
  it("is rounded down, and reckoned from the former price when there is one", () => {
    const { rerender } = render(<Options regular={{ ...regular, price: "16.01" }} />);
    expect(screen.getByText("Save 19%")).toBeInTheDocument();
    rerender(<Options regular={{ ...regular, was: 34 }} />);
    expect(screen.getByText("Save 50%")).toBeInTheDocument();
    rerender(<Options regular={{ ...regular, price: 20 }} />);
    expect(screen.queryByText(/^Save/)).toBeNull();
  });

  it("isn't claimed between a period and one delivery", () => {
    render(<Options regular={{ ...regular, period: "month" }} />);
    expect(screen.queryByText(/^Save/)).toBeNull();
    expect(often()).toHaveAccessibleName("Regularly, €17.00 per month, every other week");
  });
});

it("warns when the terms are missing", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  render(<Options regular={{ ...regular, terms: "" }} />);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("regular.terms"));
});

it("keeps the rhythm from regular to once and back", async () => {
  const onValueChange = vi.fn();
  render(<Options defaultValue={{ type: "regular", every: "1m" }} onValueChange={onValueChange} />);
  await userEvent.click(once());
  expect(list()).toHaveTextContent("month");
  await userEvent.click(often());
  expect(onValueChange.mock.calls).toEqual([
    [{ type: "once" }],
    [{ type: "regular", every: "1m" }],
  ]);
});

it("chooses the card whose list is used", async () => {
  const onValueChange = vi.fn();
  render(<Options defaultValue={{ type: "once" }} onValueChange={onValueChange} />);
  await pick("month");
  expect(often()).toBeChecked();
  expect(onValueChange.mock.calls).toEqual([
    [{ type: "regular", every: "2w" }],
    [{ type: "regular", every: "1m" }],
  ]);
  expect(often()).toHaveAccessibleName("Regularly, €17.00 every month, save 15%");
});

it("follows its owner", () => {
  const { rerender } = render(<Options value={null} />);
  fireEvent.click(once());
  expect(once()).not.toBeChecked();
  rerender(<Options value={{ type: "regular", every: "1m" }} />);
  expect(often()).toBeChecked();
  expect(list()).toHaveTextContent("month");
});

it("goes to an interval that is there when the kept one is gone", async () => {
  const onValueChange = vi.fn();
  const { rerender } = render(<Options onValueChange={onValueChange} />);
  await pick("month");
  await userEvent.click(once());
  const intervals = [{ value: "3m", label: "three months" }];
  rerender(<Options onValueChange={onValueChange} regular={{ ...regular, intervals }} />);
  expect(often()).toHaveAccessibleName(/every three months/);
  await userEvent.click(often());
  expect(onValueChange).toHaveBeenLastCalledWith({ type: "regular", every: "3m" });
});

it("writes a single interval as text", () => {
  const single = { ...regular, intervals: [{ value: "1m", label: "month" }] };
  render(<Options regular={single} />);
  expect(screen.queryByRole("combobox")).toBeNull();
  expect(screen.getByText("month")).toBeInTheDocument();
});

it("shows and reads the later price of a trial beside the first", () => {
  render(<Options trial={{ price: 9, length: "the first box" }} />);
  const first = screen.getByText("€9.00 for the first box");
  const later = screen.getByText("then €17.00");
  expect(later.parentElement?.className).toBe(first.parentElement?.className);
  expect(later.parentElement).toHaveClass("font-semibold");
  expect(often()).toHaveAccessibleName(
    "Regularly, €9.00 for the first box, then €17.00 every other week, save 15%",
  );
});

describe("one way only", () => {
  it("is text, with its terms, and is sent", () => {
    render(
      <form>
        <Options once={undefined} name="buy" />
      </form>,
    );
    expect(screen.queryByRole("radio")).toBeNull();
    const group = screen.getByRole("group", { name: "How to buy" });
    expect(within(group).getByText("Regularly")).toBeInTheDocument();
    expect(group).toHaveTextContent("Pause or stop whenever you like.");
    const data = new FormData(document.querySelector("form") as HTMLFormElement);
    expect([...data]).toEqual([
      ["buy-every", "2w"],
      ["buy", "regular"],
    ]);
  });

  it("has no rhythm when it is once", () => {
    render(<Options regular={undefined} />);
    expect(screen.getByRole("group")).toHaveTextContent("Once€20.00");
  });
});

it("says why a way can't be had", async () => {
  const onValueChange = vi.fn();
  render(
    <Options
      onValueChange={onValueChange}
      regular={{ ...regular, unavailable: "Not for gift cards." }}
    />,
  );
  expect(often()).toHaveAttribute("aria-disabled", "true");
  expect(often()).toHaveAccessibleDescription("Not for gift cards.");
  expect(list()).toHaveAttribute("aria-disabled", "true");
  await userEvent.click(often());
  expect(onValueChange).not.toHaveBeenCalled();
});

describe("in a form", () => {
  const data = () => {
    const entries = new FormData(document.querySelector("form") as HTMLFormElement);
    return Object.fromEntries(entries);
  };

  it("sends both parts, and how often only with the regular way", async () => {
    render(
      <form>
        <Options name="buy" defaultValue={{ type: "once" }} />
        <button type="reset">Again</button>
      </form>,
    );
    expect(data()).toEqual({ buy: "once" });
    await pick("month");
    expect(data()).toEqual({ buy: "regular", "buy-every": "1m" });
    await userEvent.click(screen.getByText("Again"));
    await vi.waitFor(() => expect(data()).toEqual({ buy: "once" }));
    expect(list()).toHaveTextContent("other week");
  });

  it.each([1, 2])("sends nothing while it is disabled, with %i intervals", (count) => {
    const some = { ...regular, intervals: regular.intervals.slice(0, count) };
    const defaultValue = { type: "regular", every: "2w" } as const;
    render(
      <form>
        <Options name="buy" disabled regular={some} defaultValue={defaultValue} />
        <Options name="alone" disabled regular={some} once={undefined} />
        <Options name="out" regular={{ ...some, unavailable: "Sold out." }} once={undefined} />
        <Field disabled>
          <Options name="field" regular={some} defaultValue={defaultValue} />
        </Field>
        <Field disabled>
          <Options name="single" regular={some} once={undefined} />
        </Field>
      </form>,
    );
    expect(data()).toEqual({});
  });

  it("can't be changed in a disabled Field, by its list either", async () => {
    const onValueChange = vi.fn();
    render(
      <Field disabled>
        <Options onValueChange={onValueChange} />
      </Field>,
    );
    expect(list()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(list());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("hands both parts to onFormSubmit, also with one interval or one way", async () => {
    const onFormSubmit = vi.fn();
    const single = { ...regular, intervals: regular.intervals.slice(0, 1) };
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="buy">
          <Options name="buy" regular={single} defaultValue={{ type: "regular", every: "2w" }} />
        </Field>
        <Field name="box">
          <FieldLabel>Your box</FieldLabel>
          <Options name="box" once={undefined} />
        </Field>
        <button type="submit">Next</button>
      </Form>,
    );
    expect(screen.getByRole("group", { name: "Your box" })).toBeInTheDocument();
    await userEvent.click(screen.getByText("Your box"));
    expect(list()).toHaveFocus();
    await userEvent.click(screen.getByText("Next"));
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({
      buy: "regular",
      "buy-every": "2w",
      box: "regular",
      "box-every": "2w",
    });
  });

  it("takes the label of a Field, and can be required", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="buy">
          <FieldLabel>Your coffee</FieldLabel>
          <Options name="buy" required />
        </Field>
        <button type="submit">Next</button>
      </Form>,
    );
    expect(screen.getByRole("radiogroup", { name: "Your coffee" })).toBeInTheDocument();
    expect(list()).toHaveAccessibleName("Every");
    await userEvent.click(screen.getByText("Next"));
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.click(often());
    await userEvent.click(screen.getByText("Next"));
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({ buy: "regular", "buy-every": "2w" });
  });
});

it("puts the regular way first when asked, and draws rows in one frame", () => {
  render(<Options order="regular-first" variant="rows" />);
  expect(screen.getAllByRole("radio")[0]).toBe(often());
  expect(document.querySelector("[data-slot=choice-card]")).toHaveClass("rounded-b-none");
});

it("passes on the rest of its props, and a ref", () => {
  const ref = createRef<HTMLDivElement>();
  render(
    <SubscriptionOptions
      ref={ref}
      id="buy"
      className="max-w-sm"
      currency="EUR"
      once={{ price: 5 }}
      regular={regular}
      labels={{ name: "Kaufart" }}
    />,
  );
  expect(ref.current).toHaveAttribute("id", "buy");
  expect(ref.current).toHaveClass("max-w-sm");
  expect(ref.current).toHaveAccessibleName("Kaufart");
});

it("is accessible, and draws on a server", async () => {
  const { container } = render(<Options trial={{ price: 9, length: "the first box" }} />);
  await expectNoA11yViolations(container);
  expect(renderToString(<Options />)).toContain("Pause or stop");
});
