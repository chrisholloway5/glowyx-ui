import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type Company, CompanyLookup } from "./company-lookup.js";

const hamburg: Company = {
  id: "1",
  name: "Nordwind GmbH",
  number: "1234",
  numberLabel: "HRB",
  address: ["Hafen 1", "Hamburg"],
  state: "active",
};
const bremen: Company = {
  id: "2",
  name: "Nordwind GmbH",
  number: "99",
  numberLabel: "HRB",
  address: ["Markt 2", "Bremen"],
  state: "closed",
  since: "2024",
};
const load = vi.fn(async () => ({ items: [hamburg, bremen] }));
const shared = { load, delay: 0, "aria-label": "Company" };

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Company" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const search = async () => {
  await userEvent.click(input());
  await userEvent.keyboard("no");
  await waitFor(() => expect(options()).toHaveLength(2));
};
const card = () => screen.getByRole("group", { name: "Nordwind GmbH" });
const hidden = () => document.querySelector<HTMLInputElement>("input[type=hidden][name=firm]");

describe("CompanyLookup", () => {
  it("tells two firms of one name apart in what is read, and says closed in words", async () => {
    render(<CompanyLookup {...shared} />);
    await search();
    expect(options()).toEqual([
      "Nordwind GmbH, Hamburg, HRB 1234",
      "Nordwind GmbH, Bremen, HRB 99, Closed since 2024",
    ]);
    expect(screen.getByText("Bremen").parentElement).toHaveClass("font-semibold");
  });

  it("shows a card with what was chosen, posts its id and focuses Change", async () => {
    const onValueChange = vi.fn();
    render(<CompanyLookup {...shared} name="firm" onValueChange={onValueChange} />);
    await search();
    await userEvent.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(card()).toHaveTextContent("Hafen 1");
    expect(card()).toHaveTextContent("HRB 1234");
    expect(hidden()).toHaveValue("1");
    expect(onValueChange.mock.calls[0]?.[0]).toBe(hamburg);
    expect(screen.getByRole("button", { name: "Change" })).toHaveFocus();
  });

  it("warns when a closed one is chosen, and shuts it out with allowClosed false", async () => {
    const first = render(<CompanyLookup {...shared} />);
    await search();
    await userEvent.click(screen.getByRole("option", { name: /Bremen/ }));
    expect(card().querySelector("[data-slot=company-lookup-warning]")).toHaveTextContent(
      "Closed since 2024",
    );
    first.unmount();
    const onValueChange = vi.fn();
    render(<CompanyLookup {...shared} allowClosed={false} onValueChange={onValueChange} />);
    await search();
    const option = screen.getByRole("option", { name: /Bremen/ });
    expect(option).toHaveAttribute("aria-disabled", "true");
    expect(option).toHaveTextContent("can't be chosen");
    await userEvent.click(option);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("gives back the old one with Escape after Change", async () => {
    const onValueChange = vi.fn();
    render(<CompanyLookup {...shared} defaultValue={hamburg} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(input()).toHaveFocus();
    expect(input()).toHaveValue("Nordwind GmbH");
    expect(input().selectionEnd).toBe("Nordwind GmbH".length);
    await userEvent.keyboard("{Escape}");
    expect(card()).toHaveTextContent("Hamburg");
    expect(screen.getByRole("button", { name: "Change" })).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("searches a pasted number at once, as it was typed", async () => {
    const asked = vi.fn(async () => ({ items: [hamburg] }));
    render(<CompanyLookup aria-label="Company" load={asked} delay={60_000} />);
    await userEvent.click(input());
    await userEvent.paste("DE HRB 12.34");
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
    expect(asked.mock.calls[0]).toMatchObject([{ query: "DE HRB 12.34" }]);
  });

  it("switches to typing by hand with the name that was typed, and back", async () => {
    const onValueChange = vi.fn();
    render(
      <CompanyLookup
        {...shared}
        name="firm"
        onValueChange={onValueChange}
        byHand={(name) => <input aria-label="Name by hand" defaultValue={name} />}
      />,
    );
    await search();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Not in the list" }));
    expect(screen.getByRole("textbox", { name: "Name by hand" })).toHaveValue("no");
    expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: "by-hand" });
    await userEvent.click(screen.getByRole("button", { name: "Search the register" }));
    expect(input()).toHaveFocus();
  });

  it("goes back to the default at a reset of the form", async () => {
    render(
      <form>
        <CompanyLookup {...shared} name="firm" defaultValue={hamburg} />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    await userEvent.clear(input());
    await userEvent.keyboard("no");
    await userEvent.click(await screen.findByRole("option", { name: /Bremen/ }));
    expect(hidden()).toHaveValue("2");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(hidden()).toHaveValue("1"));
  });

  it("passes className to the root and the ref to the input, and hydrates", async () => {
    const ref = createRef<HTMLInputElement>();
    const rendered = render(<CompanyLookup {...shared} ref={ref} className="opacity-50" />);
    expect(ref.current).toBe(input());
    expect(rendered.container.firstElementChild).toHaveClass("opacity-50");
    rendered.unmount();
    const tree = <CompanyLookup {...shared} defaultValue={bremen} />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(tree);
    document.body.append(host);
    const error = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(host, <StrictMode>{tree}</StrictMode>));
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
    error.mockRestore();
  });

  it("writes the day for a German reader once the server's page has woken", async () => {
    const closed = { ...bremen, state: "closed" as const, since: "2025-05-03" };
    const tree = <CompanyLookup {...shared} defaultValue={closed} />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(tree);
    document.body.append(host);
    expect(host).toHaveTextContent("Closed since May 3, 2025");
    // A call with no locale writes German, as a visitor's browser might.
    const Original = Intl.DateTimeFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(German);
    const error = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(host, <StrictMode>{tree}</StrictMode>));
    expect(error).not.toHaveBeenCalled();
    expect(host).toHaveTextContent("Closed since 3. Mai 2025");
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
  });

  it("keeps the focus when somebody else chooses or takes the company away", async () => {
    const { rerender } = render(<CompanyLookup {...shared} value={bremen} />);
    screen.getByRole("button", { name: "Change" }).focus();
    rerender(<CompanyLookup {...shared} value={hamburg} />);
    expect(screen.getByRole("button", { name: "Change" })).toHaveFocus();
    rerender(<CompanyLookup {...shared} value={null} />);
    await waitFor(() => expect(input()).toHaveFocus());
    rerender(<CompanyLookup {...shared} value={bremen} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Change" })).toHaveFocus());
  });

  it("has no axe violations, open and chosen", async () => {
    render(<CompanyLookup {...shared} byHand={<input aria-label="Name" />} />);
    await search();
    await expectNoA11yViolations(document.body);
    await userEvent.click(screen.getByRole("option", { name: /Bremen/ }));
    await expectNoA11yViolations(document.body);
  });
});
