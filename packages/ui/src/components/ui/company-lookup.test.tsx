import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { type Company, CompanyLookup } from "./company-lookup.js";
import { Field, FieldLabel } from "./field.js";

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
const leeds: Company = { id: "3", name: "Quill", address: ["Leeds"], state: "active" };
const card = () => screen.getByRole("group", { name: "Nordwind GmbH" });
const dataOf = () => [...new FormData(document.querySelector("form") as HTMLFormElement)];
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

  it("makes bold what tells apart one that a further page brings", async () => {
    const load = async ({ cursor }: AsyncOptionsRequest): Promise<AsyncOptionsPage<Company>> =>
      cursor ? { items: [bremen] } : { items: [hamburg, leeds], cursor: "1" };
    render(<CompanyLookup {...shared} load={load} />);
    await userEvent.click(input());
    await userEvent.keyboard("no");
    await waitFor(() => expect(options()).toHaveLength(2));
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(options()).toHaveLength(3));
    expect(screen.getByText("Hamburg").parentElement).toHaveClass("font-semibold");
  });

  it("leaves out a legal form that the name ends with", async () => {
    render(<CompanyLookup {...shared} />);
    await userEvent.click(input());
    await userEvent.keyboard("no");
    await waitFor(() => expect(options()).toHaveLength(2));
    expect(options()[0]).toBe("Nordwind GmbH, Hamburg, HRB 1234");
  });

  it("takes the company away once an emptied field is left", async () => {
    const onValueChange = vi.fn();
    render(
      <form>
        <CompanyLookup
          {...shared}
          name="firm"
          defaultValue={hamburg}
          onValueChange={onValueChange}
        />
        <button type="button">After</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    await userEvent.clear(input());
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText("After"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]).toMatchObject([null, { reason: "clear" }]);
    expect(dataOf()).toEqual([["firm", ""]]);
    expect(input()).toHaveValue("");
  });

  it("gives the name back when half a word is left, and posts it", async () => {
    render(
      <form>
        <CompanyLookup {...shared} name="firm" defaultValue={hamburg} />
        <button type="button">After</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    await userEvent.clear(input());
    await userEvent.keyboard("xy");
    await userEvent.click(screen.getByText("After"));
    expect(dataOf()).toEqual([["firm", "1"]]);
    await waitFor(() => expect(input()).toHaveValue("Nordwind GmbH"));
  });

  it("shows a company that the app gives while somebody types by hand", async () => {
    const tree = (value: Company | null) => (
      <form>
        <CompanyLookup {...shared} name="firm" value={value} byHand={<input aria-label="Hand" />} />
      </form>
    );
    const { rerender } = render(tree(null));
    await userEvent.click(screen.getByRole("button", { name: "Not in the list" }));
    expect(screen.getByRole("textbox", { name: "Hand" })).toBeInTheDocument();
    rerender(tree(hamburg));
    expect(card()).toBeInTheDocument();
    expect(dataOf()).toEqual([["firm", "1"]]);
  });

  it("posts under the name of its Field, with the card too", async () => {
    render(
      <form>
        <Field name="firm">
          <FieldLabel>Company</FieldLabel>
          <CompanyLookup load={shared.load} delay={0} />
        </Field>
      </form>,
    );
    await userEvent.click(input());
    await userEvent.keyboard("no");
    await waitFor(() => expect(options()).toHaveLength(2));
    await userEvent.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(card()).toBeInTheDocument();
    expect(dataOf()).toEqual([["firm", "1"]]);
  });

  it("posts once when the Field and the lookup both have a name", async () => {
    render(
      <form>
        <Field name="firm">
          <FieldLabel>Company</FieldLabel>
          <CompanyLookup load={shared.load} delay={0} name="firm" defaultValue={hamburg} />
        </Field>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(dataOf()).toEqual([["firm", "1"]]);
  });

  it("stops the form until one is chosen", async () => {
    render(
      <form>
        <CompanyLookup {...shared} name="firm" required />
      </form>,
    );
    const form = document.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    await userEvent.click(input());
    await userEvent.keyboard("no");
    await waitFor(() => expect(options()).toHaveLength(2));
    await userEvent.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(form.checkValidity()).toBe(true);
  });

  it("shows the card when it becomes read-only during a change, and focuses it", async () => {
    const { rerender } = render(<CompanyLookup {...shared} value={hamburg} />);
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    rerender(<CompanyLookup {...shared} value={hamburg} readOnly />);
    expect(card()).toBeInTheDocument();
    expect(card()).toHaveFocus();
  });

  it("opens nothing when an answer comes after Escape", async () => {
    let done: (v: AsyncOptionsPage<Company>) => void = () => {};
    render(
      <CompanyLookup
        {...shared}
        defaultValue={hamburg}
        load={() => new Promise((r) => (done = r))}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    await userEvent.keyboard("no");
    await userEvent.keyboard("{Escape}");
    await act(async () => done({ items: [bremen] }));
    expect(card()).toBeInTheDocument();
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("refuses a closed one with the keyboard too", async () => {
    const closed = { ...bremen, state: "closed" as const };
    const onValueChange = vi.fn();
    render(
      <CompanyLookup
        {...shared}
        allowClosed={false}
        load={async () => ({ items: [closed] })}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(input());
    await userEvent.keyboard("no");
    await waitFor(() => expect(options()).toHaveLength(1));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("leaves an emptied field empty while somebody works in it", async () => {
    const onValueChange = vi.fn();
    render(<CompanyLookup {...shared} defaultValue={hamburg} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    await userEvent.clear(input());
    expect(input()).toHaveValue("");
    await userEvent.click(document.querySelector("[data-slot=combobox-trigger]") as HTMLElement);
    expect(input()).toHaveValue("");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(input());
    await userEvent.keyboard("{Escape}");
    expect(card()).toBeInTheDocument();
    // Begun again, it has the name again.
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(input()).toHaveValue("Nordwind GmbH");
  });

  it("tells nothing when the same company is chosen again", async () => {
    const onValueChange = vi.fn();
    render(<CompanyLookup {...shared} defaultValue={hamburg} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    await userEvent.clear(input());
    await search();
    await userEvent.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(card()).toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
