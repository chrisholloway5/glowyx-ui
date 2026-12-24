import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { CountryCode } from "../../lib/region-data.js";
import { CountrySelect, CurrencySelect } from "./country-select.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

// A few are quicker to draw than all of them.
const some: readonly CountryCode[] = ["DE", "AT", "FR", "GB", "IE", "ZM", "SE"];
const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Country" });
const options = () => screen.getAllByRole("option").map((option) => option.textContent);
const dataOf = (form: HTMLElement) => [...new FormData(form as HTMLFormElement)];

afterEach(() => void vi.unstubAllGlobals());

function Two() {
  const [code, setCode] = useState<CountryCode | null>("DE");
  return (
    <>
      <CountrySelect
        aria-label="Country"
        locale="en"
        countries={some}
        value={code}
        onValueChange={(next) => next !== "FR" && setCode(next)}
      />
      <button type="button" onClick={() => setCode(null)}>
        None
      </button>
    </>
  );
}

describe("CountrySelect", () => {
  it("takes the country that has just come first when Enter follows without a pause", async () => {
    render(<CountrySelect aria-label="Country" locale="en" countries={["DM", "DO"]} />);
    // "DO" is the code of the Dominican Republic, and "dom" begins only the name of Dominica in full.
    await userEvent.type(input(), "do");
    expect(options()[0]).toContain("Dominican Republic");
    await userEvent.setup({ delay: null }).keyboard("m{Enter}");
    expect(input()).toHaveValue("Dominica");
  });

  it("finds a country and gives its code", async () => {
    const onValueChange = vi.fn();
    render(
      <CountrySelect
        aria-label="Country"
        locale="en"
        countries={some}
        onValueChange={onValueChange}
      />,
    );
    expect(input()).toHaveAttribute("placeholder", "Choose a country");
    await userEvent.type(input(), "+49");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await userEvent.keyboard("{Enter}");
    expect(input()).toHaveValue("Germany");
    expect(onValueChange.mock.calls).toEqual([
      ["DE", expect.objectContaining({ reason: "item-press" })],
    ]);
    await userEvent.clear(input());
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
    await userEvent.type(input(), "qqq");
    expect(await screen.findByText("No country found")).toBeInTheDocument();
  });

  it("sorts the names for their language, and puts the likely ones on top as well", async () => {
    render(
      <CountrySelect
        aria-label="Country"
        locale="de"
        countries={some}
        exclude={["IE"]}
        first={["GB", "IE"]}
        names={{ GB: "Großbritannien" }}
      />,
    );
    await userEvent.click(input());
    expect(options()).toEqual([
      "GBGroßbritannien",
      "DEDeutschland",
      "FRFrankreich",
      "GBGroßbritannien",
      "ATÖsterreich",
      "ZMSambia",
      "SESchweden",
    ]);
    const group = screen.getByRole("group", { name: "Suggested" });
    expect(group.querySelectorAll("[role=option]")).toHaveLength(1);
    // The code is a mark for the eye.
    expect(screen.getAllByRole("option", { name: "Deutschland" })).toHaveLength(1);
    await userEvent.type(input(), "gro");
    expect(options()).toEqual(["GBGroßbritannien"]);
  });

  it.each([
    ["Germany", "DE"],
    ["de", "DE"],
    ["Deutschland", "DE"],
  ])("takes %s from the browser and opens nothing", async (text, code) => {
    const onValueChange = vi.fn();
    render(<CountrySelect aria-label="Country" locale="fr" onValueChange={onValueChange} />);
    expect(input()).toHaveAttribute("autocomplete", "country-name");
    // It says no kind of input, unlike a person who types.
    fireEvent.input(input(), { target: { value: text } });
    expect(onValueChange).toHaveBeenCalledWith(code, expect.anything());
    expect(input()).toHaveValue("Allemagne");
    expect(input()).toHaveAttribute("aria-expanded", "false");
    fireEvent.input(input(), { target: { value: "Hamburg" } });
    expect(input()).toHaveValue("Allemagne");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("takes a whole name or code when somebody goes on with Tab, and nothing less", async () => {
    const onValueChange = vi.fn();
    render(
      <>
        <CountrySelect
          aria-label="Country"
          locale="en"
          countries={some}
          onValueChange={onValueChange}
        />
        <input aria-label="Town" />
      </>,
    );
    await userEvent.type(input(), "ireland");
    await userEvent.tab();
    await waitFor(() => expect(input()).toHaveValue("Ireland"));
    expect(screen.getByLabelText("Town")).toHaveFocus();
    expect(onValueChange.mock.calls).toEqual([["IE", expect.anything()]]);
    await userEvent.clear(input());
    await userEvent.type(input(), "germ");
    await userEvent.tab();
    await waitFor(() => expect(input()).toHaveValue(""));
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
  });

  it("shows the code alone when asked, and still finds names", async () => {
    render(
      <CountrySelect
        aria-label="Country"
        locale="en"
        countries={some}
        display="code"
        defaultValue="FR"
      />,
    );
    expect(input()).toHaveValue("FR");
    await userEvent.clear(input());
    await userEvent.type(input(), "swed");
    expect(screen.getByRole("option")).toHaveAccessibleName(/SE\s*Sweden/);
    await userEvent.keyboard("{Enter}");
    expect(input()).toHaveValue("SE");
  });

  it("submits the code, is checked when required, and goes back to its default", async () => {
    const onFormSubmit = vi.fn();
    const { rerender } = render(
      <Form aria-label="Address" onFormSubmit={onFormSubmit}>
        <Field name="country">
          <FieldLabel>Country</FieldLabel>
          <CountrySelect locale="en" countries={some} required />
          <FieldError>Choose a country.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(input()).toBeInvalid();
    expect(input()).toHaveFocus();
    expect(input()).toHaveAccessibleDescription("Choose a country.");
    await userEvent.type(input(), "aus{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit).toHaveBeenCalledWith({ country: "AT" }, expect.anything());

    rerender(
      <form aria-label="Address">
        <CountrySelect
          aria-label="Country"
          name="to"
          locale="en"
          countries={some}
          defaultValue="IE"
        />
      </form>,
    );
    const form = screen.getByRole<HTMLFormElement>("form");
    await userEvent.clear(input());
    await userEvent.type(input(), "fr{Enter}");
    expect(dataOf(form)).toEqual([["to", "FR"]]);
    act(() => form.reset());
    await waitFor(() => expect(input()).toHaveValue("Ireland"));
    expect(dataOf(form)).toEqual([["to", "IE"]]);
  });

  it("can be controlled, also from the outside", async () => {
    render(<Two />);
    await userEvent.clear(input());
    await userEvent.type(input(), "ire{Enter}");
    expect(input()).toHaveValue("Ireland");
    await userEvent.click(screen.getByRole("button", { name: "None" }));
    expect(input()).toHaveValue("");
  });

  it("takes several, with the search in the list", async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Trip">
        <CountrySelect
          multiple
          aria-label="Country"
          name="to"
          locale="en"
          countries={some}
          defaultValue={["DE"]}
          onValueChange={onValueChange}
        />
      </form>,
    );
    expect(screen.getByRole("combobox", { name: "Country" })).toHaveTextContent("Germany");
    await userEvent.click(screen.getByRole("combobox", { name: "Country" }));
    await userEvent.type(await screen.findByPlaceholderText("Find a country"), "ire{Enter}");
    expect(onValueChange).toHaveBeenCalledWith(["DE", "IE"], expect.anything());
    expect(dataOf(document.querySelector("form") as HTMLElement)).toEqual([
      ["to", "DE"],
      ["to", "IE"],
    ]);
  });

  it("is the browser's select where people use a finger, and keeps its value", async () => {
    const finger = {
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    vi.stubGlobal("matchMedia", () => finger);
    const onValueChange = vi.fn();
    const ref = createRef<HTMLElement>();
    render(
      <form aria-label="Address">
        <CountrySelect
          ref={ref}
          aria-label="Country"
          name="to"
          locale="en"
          countries={["DE", "FR"]}
          first={["FR"]}
          onValueChange={onValueChange}
        />
      </form>,
    );
    const select = screen.getByRole<HTMLSelectElement>("combobox", { name: "Country" });
    expect(select.localName).toBe("select");
    expect(ref.current).toBe(select);
    expect(select).toHaveDisplayValue("Choose a country");
    expect(screen.getByRole("group", { name: "Suggested" })).toBeInTheDocument();
    await userEvent.selectOptions(select, "FR");
    expect(onValueChange).toHaveBeenCalledWith("FR", expect.anything());
    act(() => screen.getByRole<HTMLFormElement>("form").reset());
    await waitFor(() => expect(select).toHaveDisplayValue("Choose a country"));
  });

  it("shows a country that is no longer offered, and can take a native choice back", async () => {
    const onValueChange = vi.fn();
    render(
      <CountrySelect
        native
        showClear
        aria-label="Country"
        locale="en"
        countries={["DE"]}
        defaultValue="FR"
        onValueChange={onValueChange}
      />,
    );
    const select = screen.getByRole("combobox", { name: "Country" });
    expect(select).toHaveDisplayValue("France");
    await userEvent.selectOptions(select, "Choose a country");
    expect(onValueChange).toHaveBeenCalledWith(null, expect.anything());
  });

  it("hydrates without a word in a browser of another language", async () => {
    vi.stubGlobal("navigator", { ...navigator, language: "de", languages: ["de"] });
    const page = (
      <StrictMode>
        <CountrySelect aria-label="Country" countries={some} defaultValue="DE" />
        <CountrySelect native aria-label="To" countries={some} defaultValue="AT" />
      </StrictMode>
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(page);
    expect(box.innerHTML).toContain("Germany");
    const root = await act(async () => hydrateRoot(box, page));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    act(() => root.unmount());
    box.remove();
  });

  it("can't be changed while read-only, also where people use a finger", async () => {
    render(
      <CountrySelect native readOnly aria-label="Country" countries={some} defaultValue="DE" />,
    );
    expect(input().localName).toBe("input");
    expect(input()).toHaveAttribute("readonly");
  });

  it("passes axe with its list open", async () => {
    const { container } = render(
      <CountrySelect aria-label="Country" locale="en" countries={some} first={["GB"]} />,
    );
    await userEvent.click(input());
    await expectNoA11yViolations(container.ownerDocument.body);
  });
});

describe("CurrencySelect", () => {
  it("finds a currency by its symbol, and draws a mark of its own", async () => {
    const onValueChange = vi.fn();
    render(
      <CurrencySelect
        aria-label="Currency"
        locale="en"
        currencies={["USD", "EUR", "GBP", "CAD"]}
        renderMark={(code) => <i data-testid={code} />}
        onValueChange={onValueChange}
      />,
    );
    const field = screen.getByRole("combobox", { name: "Currency" });
    expect(field).toHaveAttribute("autocomplete", "transaction-currency");
    await userEvent.type(field, "$");
    expect(options()).toEqual(["US Dollar", "Canadian Dollar"]);
    expect(screen.getByTestId("USD")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("USD", expect.anything());
  });
});
