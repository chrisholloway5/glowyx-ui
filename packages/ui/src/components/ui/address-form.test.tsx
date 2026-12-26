import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { Address } from "../../lib/address-formats.js";
import {
  AddressForm,
  AddressFormField,
  type AddressFormProps,
  type AddressFormSuggestion,
} from "./address-form.js";
import { Form } from "./form.js";

const berlin: Address = {
  name: "Ana Reyes",
  line1: "Hauptstr. 5",
  postalCode: "10115",
  city: "Berlin",
  country: "DE",
};

/** With the browser's own select for the country, which a test can set in one go. */
function Ours(props: AddressFormProps) {
  return <AddressForm legend="Delivery address" locale="en" {...props} />;
}

/** One that keeps the address outside, and shows it. */
function Kept({ start, onValueChange, ...props }: AddressFormProps & { start: Address }) {
  const [address, setAddress] = useState(start);
  return (
    <>
      <Ours
        {...props}
        value={address}
        onValueChange={(next, details) => {
          setAddress(next);
          onValueChange?.(next, details);
        }}
      />
      <pre data-testid="kept">{JSON.stringify(address)}</pre>
    </>
  );
}

const kept = () => JSON.parse(screen.getByTestId("kept").textContent ?? "{}");
const field = (name: string | RegExp) => screen.getByRole<HTMLInputElement>("textbox", { name });
const country = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Country" });
const names = () =>
  Array.from(document.querySelectorAll("[data-slot=field-label]"), (label) => label.textContent);

/** Writes a country as a browser that fills in a form does, all at once. */
const fillCountry = (name: string) => fireEvent.change(country(), { target: { value: name } });

describe("AddressForm", () => {
  it("asks for what the country's mail needs, in its order and by its names", () => {
    const { rerender } = render(<Ours key="de" defaultValue={{ country: "DE" }} />);
    expect(screen.getByRole("group", { name: "Delivery address" })).toBeInTheDocument();
    expect(names()).toEqual([
      "Country",
      "Company (optional)",
      "Full name",
      "Address",
      "Flat, floor or building (optional)",
      "Postcode",
      "City",
    ]);
    rerender(<Ours key="us" defaultValue={{ country: "US" }} />);
    expect(names().slice(-3)).toEqual(["City", "State", "ZIP code"]);
    expect(field("ZIP code")).toBeRequired();
    expect(screen.getByRole("combobox", { name: "State" })).toBeRequired();
  });

  it("asks for no postcode in Hong Kong", () => {
    render(<Ours defaultValue={{ country: "HK" }} />);
    expect(names().join()).not.toMatch(/post|zip/i);
    expect(field("Area")).toBeRequired();
  });

  it("asks nobody for a state before it knows the country, but takes one", () => {
    render(<Ours />);
    expect(country()).toHaveValue("");
    expect(field("Region (optional)")).not.toBeRequired();
    expect(field("Postal code (optional)")).not.toBeRequired();
    expect(names().join()).not.toMatch(/district/i);
  });

  it("keeps what was typed when the country changes, and tells about the change", async () => {
    render(<Kept start={{ country: "DE" }} />);
    await userEvent.type(field("Full name"), "Ana Reyes");
    await userEvent.type(field("Address"), "Hauptstr. 5");
    await userEvent.type(field("Postcode"), "10115");
    await userEvent.type(field("City"), "Berlin");
    const typedIn = field("City");
    country().focus();
    fillCountry("Japan");
    expect(names()).toContain("Prefecture");
    expect(field("Full name")).toHaveValue("Ana Reyes");
    expect(field("Address")).toHaveValue("Hauptstr. 5");
    expect(field("Postal code")).toHaveValue("10115");
    expect(field("City or ward")).toHaveValue("Berlin");
    // The same field in another place, not another field.
    expect(field("City or ward")).toBe(typedIn);
    expect(country()).toHaveFocus();
    await waitFor(() => expect(screen.getByText("Fields changed for Japan")).toBeInTheDocument());
  });

  it("brings back a part that another country had no use for", () => {
    render(<Kept start={berlin} />);
    fillCountry("HK");
    expect(kept()).toEqual({
      name: "Ana Reyes",
      line1: "Hauptstr. 5",
      city: "Berlin",
      country: "HK",
    });
    fillCountry("Germany");
    expect(kept()).toEqual(berlin);
  });

  it("keeps the fields in place while the country is being typed anew", async () => {
    render(<Kept start={{ ...berlin, country: "US", region: "NY" }} />);
    await userEvent.clear(country());
    expect(kept()).toMatchObject({ country: "", region: "NY" });
    expect(screen.getByRole("combobox", { name: "State" })).toHaveValue("NY");
  });

  it("keeps all of them when a browser fills in everything at once, the country last", () => {
    const onValueChange = vi.fn();
    render(<Kept start={{ country: "DE" }} onValueChange={onValueChange} />);
    act(() => {
      const fill = (element: HTMLElement, value: string) =>
        fireEvent.change(element, { target: { value } });
      fill(field("Full name"), "Ana Reyes");
      fill(field("Address"), "1 Mill Lane");
      fill(screen.getByRole("textbox", { name: /Flat/, hidden: true }), "Flat 4");
      fill(field("City"), "Springfield");
      fill(field("Postcode"), "62701");
      fillCountry("United States");
    });
    const all = {
      name: "Ana Reyes",
      line1: "1 Mill Lane",
      line2: "Flat 4",
      city: "Springfield",
      postalCode: "62701",
      country: "US",
    };
    expect(kept()).toEqual(all);
    expect(onValueChange).toHaveBeenLastCalledWith(all, {
      reason: "input",
      fields: ["country"],
    });
    expect(field("ZIP code")).toHaveValue("62701");
    // It shows now that there is something in it.
    expect(field(/Flat, floor or building/)).toHaveValue("Flat 4");
  });

  it("takes a typed region over into a list, and doesn't mistake one code for another", () => {
    render(<Kept start={{ country: "", region: "California" }} />);
    fillCountry("United States");
    expect(screen.getByRole("combobox", { name: "State" })).toHaveValue("CA");
    fillCountry("Italy");
    expect(screen.getByRole("combobox", { name: "Province" })).toHaveValue("");
    fillCountry("United States");
    expect(screen.getByRole("combobox", { name: "State" })).toHaveValue("CA");
  });

  it("folds the second line, and opens it on demand", async () => {
    render(<Ours defaultValue={{ country: "DE" }} />);
    expect(screen.queryByRole("textbox", { name: /Flat/ })).not.toBeInTheDocument();
    const folded = screen.getByRole("textbox", { name: /Flat/, hidden: true });
    expect(folded).toHaveAttribute("tabindex", "-1");
    expect(folded).toHaveAttribute("autocomplete", "address-line2");
    await userEvent.click(screen.getByRole("button", { name: "Add flat, floor or building" }));
    expect(field(/Flat/)).toBe(folded);
    expect(folded).toHaveFocus();
    expect(folded).not.toHaveAttribute("tabindex", "-1");
    expect(screen.queryByRole("button", { name: /Add flat/ })).not.toBeInTheDocument();
  });

  it("asks about a postcode of a strange shape and doesn't block it", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <Form onSubmit={onSubmit}>
        <Ours defaultValue={{ ...berlin, postalCode: "" }} />
        <button type="submit">Send</button>
      </Form>,
    );
    expect(field("Postcode")).toHaveAccessibleDescription("For example 10115");
    await userEvent.type(field("Postcode"), "1011");
    // Nobody is asked while typing.
    expect(field("Postcode")).toHaveAccessibleDescription("For example 10115");
    await userEvent.tab();
    await waitFor(() =>
      expect(field("Postcode")).toHaveAccessibleDescription(
        /^Warning: ?It usually looks like 10115\. Is this right\?$/,
      ),
    );
    expect(field("Postcode")).not.toBeInvalid();
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await userEvent.type(field("Postcode"), "5");
    expect(field("Postcode")).toHaveAccessibleDescription("For example 10115");
  });

  it("gives the browser its tokens and a phone its keyboard", () => {
    render(<Ours autoComplete="shipping" defaultValue={{ country: "GB" }} />);
    expect(field("Full name")).toHaveAttribute("autocomplete", "shipping name");
    expect(field("Town or city")).toHaveAttribute("autocomplete", "shipping address-level2");
    expect(country()).toHaveAttribute("autocomplete", "shipping country-name");
    expect(field("Postcode")).toHaveAttribute("autocapitalize", "characters");
    // No number: it would lose its zeros.
    expect(field("Postcode").type).toBe("text");
    expect(field("Postcode")).not.toHaveAttribute("inputmode", "numeric");
    fillCountry("Germany");
    expect(field("Postcode")).toHaveAttribute("inputmode", "numeric");
  });

  it("switches them off", () => {
    render(<Ours autoComplete="off" defaultValue={{ country: "GB" }} />);
    expect(field("Full name")).toHaveAttribute("autocomplete", "off");
  });

  it("shows no list for a single country, and still sends it", () => {
    const { container } = render(
      <form>
        <Ours name="shipping" countries={["DE"]} />
      </form>,
    );
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(field("Postcode")).toBeRequired();
    fireEvent.change(field("City"), { target: { value: "Bonn" } });
    const data = new FormData(container.querySelector("form") ?? undefined);
    expect(Object.fromEntries(data)).toEqual({
      "shipping.country": "DE",
      "shipping.name": "",
      "shipping.company": "",
      "shipping.line1": "",
      "shipping.line2": "",
      "shipping.city": "Bonn",
      "shipping.postalCode": "",
    });
  });

  it("shows the list all the same while the address is somewhere else", () => {
    render(<Ours countries={["DE"]} defaultValue={{ ...berlin, country: "AT" }} />);
    expect(country()).toHaveValue("Austria");
  });

  it("sends each part once, and goes back to its first address when the form resets", async () => {
    const { container } = render(
      <form>
        <Ours name="to" defaultValue={{ ...berlin, country: "US", region: "NY" }} />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const sent = () => [...new FormData(form)].filter(([, value]) => value !== "");
    const before = sent();
    expect(before.map(([name]) => name).sort()).toEqual([
      "to.city",
      "to.country",
      "to.line1",
      "to.name",
      "to.postalCode",
      "to.region",
    ]);
    fillCountry("HK");
    fireEvent.change(field("Full name"), { target: { value: "Somebody" } });
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(field("Full name")).toHaveValue("Ana Reyes"));
    expect(screen.getByRole("combobox", { name: "State" })).toHaveValue("NY");
    expect(sent()).toEqual(before);
  });

  it("says what is missing in the shop's words, and moves to the first of them", async () => {
    render(
      <Form>
        <Ours defaultValue={{ country: "US" }} />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(field("Full name")).toHaveFocus();
    expect(field("Full name")).toHaveAccessibleDescription("Full name is missing.");
    expect(screen.getByRole("combobox", { name: "State" })).toHaveAccessibleDescription(
      "State is missing.",
    );
    expect(field("Company (optional)")).toBeValid();
  });

  it("shows a server's errors at their fields, until they are corrected", async () => {
    const errors = { city: "We don't deliver to Berlin.", postalCode: "Not in this city." };
    const { rerender } = render(<Ours defaultValue={berlin} errors={errors} />);
    expect(field("City")).toBeInvalid();
    expect(field("City")).toHaveAccessibleDescription("We don't deliver to Berlin.");
    await userEvent.type(field("City"), "n");
    expect(field("City")).toBeValid();
    expect(field("Postcode")).toBeInvalid();
    rerender(<Ours defaultValue={berlin} errors={{ ...errors }} />);
    expect(field("City")).toBeInvalid();
  });

  it("shows the errors of a Form by the names of its fields", () => {
    render(
      <Form errors={{ "shipping.line1": "This street isn't in Berlin." }}>
        <Ours name="shipping" defaultValue={berlin} />
      </Form>,
    );
    expect(field("Address")).toHaveAccessibleDescription("This street isn't in Berlin.");
  });

  it("leaves out fields on demand and keeps what they hold", () => {
    render(<Kept start={{ ...berlin, company: "Reyes & Co" }} hideFields={["company"]} />);
    expect(names().join()).not.toContain("Company");
    fireEvent.change(field("City"), { target: { value: "Bonn" } });
    expect(kept()).toEqual({ ...berlin, company: "Reyes & Co", city: "Bonn" });
  });

  it("places single fields in a layout of its owner's", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Ours defaultValue={{ country: "HK" }}>
        <AddressFormField field="name" label="Recipient" ref={ref} className="mine" />
        <AddressFormField field="postalCode" />
        <AddressFormField field="company" required description="As on the letterbox" />
      </Ours>,
    );
    // Nobody has a postcode in Hong Kong.
    expect(names()).toEqual(["Recipient", "Company"]);
    expect(ref.current).toHaveClass("mine");
    expect(field("Company")).toBeRequired();
    expect(field("Company")).toHaveAccessibleDescription("As on the letterbox");
  });

  it("takes other words, also by country", () => {
    render(
      <Ours
        defaultValue={{ country: "AT" }}
        locale="de"
        labels={{
          parts: (code) => ({ name: "Name", postalCode: code === "AT" ? "PLZ" : "Postleitzahl" }),
          optional: "(freiwillig)",
          addLine: "Stiege oder Tür",
        }}
      />,
    );
    expect(field("PLZ")).toBeInTheDocument();
    expect(field("Company (freiwillig)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stiege oder Tür" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "Deutschland" } });
    expect(field("Postleitzahl")).toBeInTheDocument();
  });

  it("is out of use as a whole", () => {
    render(<Ours disabled defaultValue={berlin} />);
    expect(screen.getByRole("group", { name: "Delivery address" })).toBeDisabled();
    for (const each of screen.getAllByRole("textbox")) expect(each).toBeDisabled();
    expect(country()).toBeDisabled();
    expect(screen.getByRole("button", { name: /Add flat/ })).toBeDisabled();
  });

  it("comes from a server as it stands in the browser", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const form = (
      <StrictMode>
        <Ours defaultValue={berlin} />
      </StrictMode>
    );
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(form);
    const root = await act(async () => hydrateRoot(box, form));
    expect(within(box).getByRole("textbox", { name: "City" })).toHaveValue("Berlin");
    expect(errors).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
    errors.mockRestore();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Ours defaultValue={{ ...berlin, country: "US" }} errors={{ city: "Not known" }} />,
    );
    await expectNoA11yViolations(container);
  });
});

describe("the place of a postcode", () => {
  const known = { city: "Berlin", region: "BE" };

  it("fills in city and region while they are empty", async () => {
    const onPostalCode = vi.fn(async () => ({ city: "New York", region: "New York" }));
    render(<Kept start={{ country: "US" }} onPostalCode={onPostalCode} />);
    await userEvent.type(field("ZIP code"), "1000");
    expect(onPostalCode).not.toHaveBeenCalled();
    await userEvent.type(field("ZIP code"), "1");
    await waitFor(() => expect(field("City")).toHaveValue("New York"));
    expect(kept()).toEqual({ country: "US", postalCode: "10001", city: "New York", region: "NY" });
    expect(onPostalCode).toHaveBeenCalledExactlyOnceWith("10001", "US", expect.any(AbortSignal));
    await waitFor(() =>
      expect(screen.getByText("Filled in: New York, New York")).toBeInTheDocument(),
    );
  });

  it("never writes over a typed city", async () => {
    const onPostalCode = vi.fn(async () => known);
    render(<Kept start={{ country: "DE" }} onPostalCode={onPostalCode} />);
    await userEvent.type(field("City"), "Bernau");
    await userEvent.type(field("Postcode"), "10115");
    await act(async () => {});
    expect(field("City")).toHaveValue("Bernau");
    expect(onPostalCode).not.toHaveBeenCalled();
  });

  it("follows another postcode only where it filled in by itself", async () => {
    const cities: Record<string, string> = { "10115": "Berlin", "53111": "Bonn" };
    const onPostalCode = async (code: string) => ({ city: cities[code] });
    render(<Kept start={{ country: "DE" }} onPostalCode={onPostalCode} />);
    await userEvent.type(field("Postcode"), "10115");
    await waitFor(() => expect(field("City")).toHaveValue("Berlin"));
    await userEvent.clear(field("Postcode"));
    await userEvent.type(field("Postcode"), "53111");
    await waitFor(() => expect(field("City")).toHaveValue("Bonn"));
    await userEvent.type(field("City"), "-Beuel");
    await userEvent.clear(field("Postcode"));
    await userEvent.type(field("Postcode"), "10115");
    await act(async () => {});
    expect(field("City")).toHaveValue("Bonn-Beuel");
  });

  it("does without an answer, and without one that comes too late", async () => {
    let answer: (place: { city: string }) => void = () => {};
    const onPostalCode = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answer = resolve;
          }),
      );
    render(<Kept start={{ country: "DE" }} onPostalCode={onPostalCode} />);
    await userEvent.type(field("Postcode"), "10115");
    await act(async () => {});
    expect(field("City")).toHaveValue("");
    await userEvent.type(field("Postcode"), "{Backspace}7");
    expect(onPostalCode).toHaveBeenCalledTimes(2);
    await userEvent.type(field("Postcode"), "{Backspace}");
    await act(async () => answer({ city: "Berlin" }));
    expect(field("City")).toHaveValue("");
  });
});

describe("the search for an address", () => {
  const found: AddressFormSuggestion[] = [
    {
      id: "1",
      label: "Hauptstr. 5, 10115 Berlin",
      address: { line1: "Hauptstr. 5", postalCode: "10115", city: "Berlin", country: "DE" },
    },
    {
      id: "2",
      label: "Hauptstr. 5, 8001 Zürich",
      address: async () => ({
        line1: "Hauptstr. 5",
        postalCode: "8001",
        city: "Zürich",
        country: "CH",
      }),
    },
  ];
  const street = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Address" });
  const offers = () => screen.queryAllByRole("option").map((option) => option.textContent);

  it("offers addresses for the first line and fills in the rest", async () => {
    const onLookup = vi.fn(async () => found);
    render(
      <Kept
        start={{ country: "DE", name: "Ana Reyes", line2: "2nd floor", city: "Bonn" }}
        onLookup={onLookup}
      />,
    );
    await userEvent.type(street(), "Ha");
    await userEvent.type(street(), "upt");
    await waitFor(() =>
      expect(offers()).toEqual([
        "Hauptstr. 5, 10115 Berlin",
        "Hauptstr. 5, 8001 Zürich",
        "Enter by hand",
      ]),
    );
    expect(onLookup).toHaveBeenLastCalledWith("Haupt", "DE", expect.any(AbortSignal));
    expect(kept().line1).toBe("Haupt");
    await userEvent.click(screen.getByRole("option", { name: /Berlin/ }));
    expect(kept()).toEqual({
      name: "Ana Reyes",
      line1: "Hauptstr. 5",
      line2: "2nd floor",
      postalCode: "10115",
      city: "Berlin",
      country: "DE",
    });
    expect(street()).toHaveValue("Hauptstr. 5");
    expect(offers()).toEqual([]);
    await waitFor(() =>
      expect(screen.getByText("Filled in: Hauptstr. 5, 10115 Berlin")).toBeInTheDocument(),
    );
  });

  it("asks once more for the parts where a service wants that, also in another country", async () => {
    render(<Kept start={{ country: "DE" }} onLookup={async () => found} />);
    await userEvent.type(street(), "Haupt");
    await userEvent.click(await screen.findByRole("option", { name: /Zürich/ }));
    await waitFor(() => expect(field("City")).toHaveValue("Zürich"));
    expect(country()).toHaveValue("Switzerland");
  });

  it("doesn't let a slow old answer take the place of a newer one", async () => {
    const answers: Record<string, (found: AddressFormSuggestion[]) => void> = {};
    const signals: Record<string, AbortSignal> = {};
    const onLookup = (query: string, _: string, signal: AbortSignal) => {
      signals[query] = signal;
      return new Promise<AddressFormSuggestion[]>((resolve) => {
        answers[query] = resolve;
      });
    };
    render(<Kept start={{ country: "DE" }} onLookup={onLookup} />);
    await userEvent.type(street(), "Haupt");
    await waitFor(() => expect(answers.Haupt).toBeDefined());
    await userEvent.type(street(), "str");
    await waitFor(() => expect(answers.Hauptstr).toBeDefined());
    expect(signals.Haupt?.aborted).toBe(true);
    const one = (label: string): AddressFormSuggestion => ({ id: label, label, address: {} });
    await act(async () => answers.Hauptstr?.([one("the new one")]));
    await act(async () => answers.Haupt?.([one("the old one")]));
    expect(offers()).toEqual(["the new one", "Enter by hand"]);
  });

  it("can be left, and keeps quiet until the line is empty again", async () => {
    const onLookup = vi.fn(async () => found);
    render(<Kept start={{ country: "DE" }} onLookup={onLookup} />);
    await userEvent.type(street(), "Haupt");
    await userEvent.click(await screen.findByRole("option", { name: "Enter by hand" }));
    expect(street()).toHaveValue("Haupt");
    expect(street()).toHaveFocus();
    onLookup.mockClear();
    await userEvent.type(street(), "str. 9");
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(onLookup).not.toHaveBeenCalled();
    await userEvent.clear(street());
    await userEvent.type(street(), "Neue");
    await waitFor(() => expect(onLookup).toHaveBeenCalled());
  });

  it("keeps the text when the search fails, and says so", async () => {
    render(
      <Kept start={{ country: "DE" }} onLookup={() => Promise.reject(new Error("offline"))} />,
    );
    await userEvent.type(street(), "Haupt");
    await waitFor(() =>
      expect(
        screen.getByText("The search doesn't work right now. Please type the address."),
      ).toBeInTheDocument(),
    );
    expect(street()).toHaveValue("Haupt");
    expect(street()).toBeValid();
  });

  it("doesn't search for what a browser fills in, and Escape leaves the text alone", async () => {
    const onLookup = vi.fn(async () => found);
    render(<Kept start={{ country: "DE" }} onLookup={onLookup} />);
    fireEvent.change(street(), { target: { value: "Hauptstr. 5" } });
    await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
    expect(onLookup).not.toHaveBeenCalled();
    street().focus();
    await userEvent.keyboard("{Escape}{Escape}");
    expect(street()).toHaveValue("Hauptstr. 5");
  });

  it("opens no list any more after an Escape that came before the answer", async () => {
    const onLookup = vi.fn(async () => found);
    render(<Kept start={{ country: "DE" }} onLookup={onLookup} />);
    await userEvent.type(street(), "Haupt{Escape}");
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
    expect(offers()).toEqual([]);
    expect(street()).toHaveValue("Haupt");
  });

  it("keeps the browser's own list away while it searches, and no longer", async () => {
    render(<Kept start={{ country: "DE" }} onLookup={async () => found} />);
    expect(street()).toHaveAttribute("autocomplete", "address-line1");
    await userEvent.type(street(), "Haupt");
    expect(street()).toHaveAttribute("autocomplete", "off");
    await userEvent.tab();
    expect(street()).toHaveAttribute("autocomplete", "address-line1");
    // Whoever types it by hand may take what the browser knows.
    await userEvent.clear(street());
    await userEvent.type(street(), "Haupt");
    await userEvent.click(await screen.findByRole("option", { name: "Enter by hand" }));
    await userEvent.type(street(), "s");
    expect(street()).toHaveAttribute("autocomplete", "address-line1");
  });
});
