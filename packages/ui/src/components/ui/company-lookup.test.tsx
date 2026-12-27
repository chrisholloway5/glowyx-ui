import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  it("stays open at the Escape that only takes back a composed word", async () => {
    render(<CompanyLookup {...shared} defaultValue={hamburg} />);
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    fireEvent.keyDown(input(), { key: "Escape", isComposing: true });
    // Safari tells it by the number of the key alone.
    fireEvent.keyDown(input(), { key: "Escape", keyCode: 229 });
    expect(input()).toHaveFocus();
    fireEvent.keyDown(input(), { key: "Escape", keyCode: 27 });
    expect(card()).toHaveTextContent("Hamburg");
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

  it("says since when, with a day in words and anything else as it was given", async () => {
    const states = [
      ["closed", undefined, "Closed"],
      ["closing", undefined, "Closing"],
      ["closing", "2027-05-03", "Closing since 3 May 2027"],
      ["closed", "autumn 2024", "Closed since autumn 2024"],
      ["closed", "2024-13-45", "Closed since 2024-13-45"],
    ] as const;
    const items = states.map(([state, since], at) => ({
      ...leeds,
      id: `${at}`,
      name: `Quill ${at}`,
      state,
      since,
    }));
    render(<CompanyLookup {...shared} load={async () => ({ items })} locale="en-GB" />);
    await userEvent.click(input());
    await userEvent.keyboard("qu");
    await waitFor(() => expect(options()).toHaveLength(states.length));
    expect(options()).toEqual(states.map(([, , said], at) => `Quill ${at}, Leeds, ${said}`));
  });

  it("reads the legal form that the name leaves out, and no label without a number", async () => {
    const items: Company[] = [
      { ...leeds, name: "Quill", form: "Ltd", numberLabel: "No." },
      { ...leeds, id: "4", name: "QUILL LTD ", form: "Ltd" },
    ];
    render(<CompanyLookup {...shared} load={async () => ({ items })} />);
    await userEvent.click(input());
    await userEvent.keyboard("qu");
    await waitFor(() => expect(options()).toHaveLength(2));
    expect(options()).toEqual(["Quill, Ltd, Leeds", "QUILL LTD , Leeds"]);
  });

  it("makes nothing bold in firms whose names differ, and heeds no capital letters", async () => {
    const items: Company[] = [
      { ...leeds, name: "Quill" },
      { ...leeds, id: "4", name: "Nordwind", address: ["Hamburg"] },
      { ...leeds, id: "5", name: "QUILL ", address: ["York"] },
    ];
    render(<CompanyLookup {...shared} load={async () => ({ items })} />);
    await userEvent.click(input());
    await userEvent.keyboard("qu");
    await waitFor(() => expect(options()).toHaveLength(3));
    const bold = [...document.querySelectorAll(".font-semibold bdi")].map((one) => one.textContent);
    expect(bold).toEqual(["Leeds", "York"]);
  });

  it("shows the card again when the form is reset during a change, and the field after typing by hand", async () => {
    const tree = (defaultValue: Company | null) => (
      <form>
        <CompanyLookup
          {...shared}
          name="firm"
          defaultValue={defaultValue}
          byHand={<input aria-label="Hand" />}
        />
      </form>
    );
    const reset = () =>
      act(async () => (document.querySelector("form") as HTMLFormElement).reset());
    const first = render(tree(hamburg));
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    await reset();
    await waitFor(() => expect(card()).toBeInTheDocument());
    first.unmount();
    render(tree(null));
    await userEvent.click(screen.getByRole("button", { name: "Not in the list" }));
    await reset();
    await waitFor(() => expect(screen.queryByRole("textbox", { name: "Hand" })).toBeNull());
    expect(input()).toBeInTheDocument();
  });

  it("shows the card when it goes out of use during a change", async () => {
    const { rerender } = render(<CompanyLookup {...shared} value={hamburg} />);
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    rerender(<CompanyLookup {...shared} value={hamburg} disabled />);
    expect(card()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change" })).toBeDisabled();
  });

  it("shows on the card what the register gave, and the country only of a foreign firm", () => {
    const lines = () =>
      [...document.querySelectorAll("[data-slot=company-lookup-line]")].map((l) => l.textContent);
    const { rerender } = render(
      <CompanyLookup {...shared} value={{ ...hamburg, country: "Germany" }} country="Germany" />,
    );
    expect(lines()).toEqual(["Hafen 1", "Hamburg", "HRB 1234"]);
    expect(document.querySelector("[data-slot=company-lookup-warning]")).toBeNull();
    rerender(
      <CompanyLookup
        {...shared}
        value={{ ...hamburg, country: "Austria", number: "" }}
        country="Germany"
      />,
    );
    expect(lines()).toEqual(["Hafen 1", "Hamburg", "Austria"]);
    rerender(<CompanyLookup {...shared} value={{ id: "9", name: "Quill", state: "active" }} />);
    expect(lines()).toEqual([]);
  });

  it("is a field that can't be written in while read-only, and posts nothing while out of use", () => {
    const tree = (props: { readOnly?: boolean; disabled?: boolean; defaultValue?: Company }) => (
      <form>
        <CompanyLookup {...shared} name="firm" {...props} byHand="Yours" />
      </form>
    );
    const first = render(tree({ readOnly: true }));
    expect(input()).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: "Not in the list" })).toBeNull();
    first.unmount();
    const second = render(tree({ disabled: true }));
    expect(input()).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Not in the list" })).toBeNull();
    second.unmount();
    const third = render(tree({ disabled: true, defaultValue: hamburg }));
    expect(screen.getByRole("button", { name: "Change" })).toBeDisabled();
    expect(dataOf()).toEqual([]);
    third.unmount();
    render(tree({ readOnly: true, defaultValue: hamburg }));
    expect(screen.queryByRole("button", { name: "Change" })).toBeNull();
    expect(dataOf()).toEqual([["firm", "1"]]);
  });

  it("waits for a pause in the typing, also after a paste", async () => {
    const load = vi.fn(async () => ({ items: [hamburg, bremen] }));
    render(<CompanyLookup {...shared} load={load} delay={400} />);
    await userEvent.click(input());
    await userEvent.keyboard("nor");
    expect(load).not.toHaveBeenCalled();
    await userEvent.clear(input());
    await userEvent.paste("HRB 1234");
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1), { timeout: 300 });
    await userEvent.keyboard("5");
    expect(load).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });

  it("hands an error on, and lets an active firm be chosen where closed ones can't", async () => {
    const onError = vi.fn();
    const error = new Error("offline");
    const first = render(
      <CompanyLookup {...shared} load={() => Promise.reject(error)} onError={onError} />,
    );
    await userEvent.click(input());
    await userEvent.keyboard("no");
    await waitFor(() => expect(onError).toHaveBeenCalledWith(error));
    first.unmount();
    render(<CompanyLookup {...shared} allowClosed={false} />);
    await search();
    await userEvent.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(card()).toBeInTheDocument();
  });

  it("can be refused each time, and marks the whole name when Change is pressed", async () => {
    const refuse = vi.fn((_: Company | null, details: { cancel: () => void }) => details.cancel());
    const view = render(
      <CompanyLookup {...shared} onValueChange={refuse} byHand={<input aria-label="Hand" />} />,
    );
    await search();
    await userEvent.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(refuse).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("group", { name: "Nordwind GmbH" })).toBeNull();
    // Whoever was refused can choose another one at once.
    expect(options()).toHaveLength(2);
    await userEvent.click(screen.getByText("Not in the list"));
    expect(refuse).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("textbox", { name: "Hand" })).toBeNull();
    view.unmount();
    render(<CompanyLookup {...shared} defaultValue={hamburg} onValueChange={refuse} />);
    await userEvent.click(screen.getByRole("button", { name: "Change" }));
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, "Nordwind GmbH".length]);
    await userEvent.clear(input());
    await userEvent.click(document.body);
    expect(refuse).toHaveBeenCalledTimes(3);
    expect(card()).toBeInTheDocument();
  });

  it("tells nothing when what was typed is taken away again and nothing was chosen", async () => {
    const onValueChange = vi.fn();
    render(<CompanyLookup {...shared} onValueChange={onValueChange} />);
    await search();
    await userEvent.clear(input());
    await userEvent.tab();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("puts another company in the place of the one on the card, or the same one again", async () => {
    render(<CompanyLookup {...shared} defaultValue={hamburg} />);
    for (const [name, line] of [
      [/Bremen/, "Bremen"],
      [/Bremen/, "Bremen"],
      [/Hamburg/, "Hamburg"],
    ] as const) {
      await userEvent.click(screen.getByRole("button", { name: "Change" }));
      await search();
      await userEvent.click(screen.getByRole("option", { name }));
      expect(card()).toHaveTextContent(line);
    }
  });
});
