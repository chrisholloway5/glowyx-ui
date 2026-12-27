import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { RecordPicker } from "./record-picker.js";

interface Customer {
  id: string;
  name: string;
  town: string;
  closed?: boolean;
  href?: string;
}
const acme: Customer = { id: "1", name: "Acme", town: "Hamburg", href: "/customers/1" };
const bolt: Customer = { id: "2", name: "Bolt", town: "Leeds", closed: true };
const cove: Customer = { id: "3", name: "Cove", town: "Porto", href: "javascript:alert(1)" };
const all = [acme, bolt, cove];

const shared = {
  load: async ({ query }: { query: string }) => ({
    items: all.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase())),
  }),
  getId: ({ id }: Customer) => id,
  getTitle: ({ name }: Customer) => name,
  kindLabel: { one: "customer", other: "customers" },
  fields: [{ id: "town", label: "Town", value: ({ town }: Customer) => town }],
  delay: 0,
  "aria-label": "Customer",
} as const;

const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Customer" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const type = async (text: string) => {
  await userEvent.click(input());
  await userEvent.keyboard(text);
};
const createRow = (name = "Create “Dune”") => screen.findByRole("option", { name });
const chips = () =>
  [...document.querySelectorAll("[data-slot=multi-select-chip-label]")].map((c) => c.textContent);

describe("RecordPicker", () => {
  it("reads title and then each field with its label", async () => {
    render(<RecordPicker<Customer> {...shared} />);
    await userEvent.click(input());
    await waitFor(() => expect(options()[0]).toBe("Acme, Town: Hamburg"));
  });

  it("creates once with two presses, chooses it and gives the field the focus", async () => {
    let done: (value: Customer) => void = () => {};
    const onCreate = vi.fn(() => new Promise<Customer>((resolve) => (done = resolve)));
    const onValueChange = vi.fn();
    render(
      <RecordPicker<Customer> {...shared} onCreate={onCreate} onValueChange={onValueChange} />,
    );
    await type("Dune");
    await userEvent.click(await createRow());
    await userEvent.click(await createRow("Creating “Dune”"));
    expect(onCreate).toHaveBeenCalledTimes(1);
    await act(async () => done({ id: "9", name: "Dune", town: "Oslo" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe("9");
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: "create" });
    await waitFor(() => expect(input()).toHaveValue("Dune"));
    expect(input()).toHaveFocus();
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("leaves the focus where somebody has gone while it was creating", async () => {
    let done: (value: Customer) => void = () => {};
    const onCreate = () => new Promise<Customer>((resolve) => (done = resolve));
    render(
      <>
        <RecordPicker<Customer> {...shared} onCreate={onCreate} />
        <button type="button">Elsewhere</button>
      </>,
    );
    await type("Dune");
    await userEvent.click(await createRow());
    const elsewhere = screen.getByText("Elsewhere");
    act(() => elsewhere.focus());
    await act(async () => done({ id: "9", name: "Dune", town: "Oslo" }));
    expect(elsewhere).toHaveFocus();
  });

  it("lets a late record overwrite nothing that was decided meanwhile", async () => {
    let done: (value: Customer) => void = () => {};
    const onCreate = () => new Promise<Customer>((resolve) => (done = resolve));
    const onValueChange = vi.fn();
    const tree = (value: string | null) => (
      <RecordPicker<Customer>
        {...shared}
        value={value}
        onCreate={onCreate}
        onValueChange={onValueChange}
      />
    );
    const { rerender } = render(tree(null));
    await type("Dune");
    await userEvent.click(await createRow());
    rerender(tree("1"));
    await act(async () => done({ id: "9", name: "Dune", town: "Oslo" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("says nothing of a late record to a form that was reset", async () => {
    let done: (value: Customer) => void = () => {};
    const onCreate = () => new Promise<Customer>((resolve) => (done = resolve));
    const onValueChange = vi.fn();
    render(
      <form>
        <RecordPicker<Customer, true>
          {...shared}
          multiple
          onCreate={onCreate}
          onValueChange={onValueChange}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    await type("Dune");
    await userEvent.click(await createRow());
    fireEvent.click(screen.getByText("Reset"));
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    await act(async () => done({ id: "9", name: "Dune", town: "Oslo" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(chips()).toEqual([]);
  });

  it("leaves a list open that was opened again before the record came", async () => {
    let done: (value: Customer) => void = () => {};
    const onCreate = () => new Promise<Customer>((resolve) => (done = resolve));
    render(<RecordPicker<Customer> {...shared} onCreate={onCreate} />);
    await type("Dune");
    await userEvent.click(await createRow());
    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("listbox");
    await act(async () => done({ id: "9", name: "Dune", town: "Oslo" }));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("joins a new one as a chip, and leaves the list open", async () => {
    const onCreate = async (name: string) => ({ id: "9", name, town: "Oslo" });
    render(<RecordPicker<Customer, true> {...shared} multiple onCreate={onCreate} />);
    await type("Dune");
    await userEvent.click(await createRow());
    await waitFor(() => expect(chips()).toEqual(["Dune"]));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("keeps the text when creating is refused, and says why in the row", async () => {
    render(
      <RecordPicker<Customer>
        {...shared}
        onError={() => {}}
        onCreate={async () => {
          throw new Error("taken");
        }}
      />,
    );
    await type("Dune");
    await userEvent.click(await createRow());
    await waitFor(() =>
      expect(screen.getByRole("option")).toHaveTextContent("“Dune” couldn't be created."),
    );
    expect(input()).toHaveValue("Dune");
  });

  it("chooses nothing when the person gives up", async () => {
    const onValueChange = vi.fn();
    render(
      <RecordPicker<Customer>
        {...shared}
        onCreate={async () => null}
        onValueChange={onValueChange}
      />,
    );
    await type("Dune");
    await userEvent.click(await createRow());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(input()).toHaveValue("Dune");
  });

  it("stops the mouse and Enter on one that can't be chosen, and says why", async () => {
    const onValueChange = vi.fn();
    render(
      <RecordPicker<Customer>
        {...shared}
        canChoose={(item) => (item.closed ? "Account is closed" : true)}
        onValueChange={onValueChange}
      />,
    );
    await type("Bolt");
    const option = await screen.findByRole("option", { name: /Bolt/ });
    await waitFor(() => expect(options()).toHaveLength(1));
    expect(option).toHaveAttribute("aria-disabled", "true");
    expect(option).toHaveTextContent("Account is closed");
    await userEvent.click(option);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("links a chip to its record, but never to a script", async () => {
    render(
      <RecordPicker<Customer, true>
        {...shared}
        multiple
        getHref={({ href }) => href}
        knownRecords={all}
        defaultValue={["1", "3"]}
      />,
    );
    expect(screen.getByRole("link", { name: "Acme", hidden: true })).toHaveAttribute(
      "href",
      "/customers/1",
    );
    expect(screen.queryByRole("link", { name: "Cove", hidden: true })).toBeNull();
    expect(screen.getByRole("button", { name: "Remove Acme", hidden: true })).toBeInTheDocument();
  });

  it("joins no more than max, and offers no new one then", async () => {
    render(
      <RecordPicker<Customer, true>
        {...shared}
        multiple
        max={1}
        knownRecords={all}
        defaultValue={["1"]}
        onCreate={async () => null}
      />,
    );
    await type("o");
    await waitFor(() => expect(screen.getAllByRole("option").length).toBeGreaterThan(0));
    expect(screen.queryByRole("option", { name: /Create/ })).toBeNull();
    expect(screen.getByText("You can choose 1 at most.")).toBeInTheDocument();
  });

  it("says in its own words that none is found", async () => {
    render(<RecordPicker<Customer> {...shared} />);
    await type("zzz");
    expect(await screen.findByText("No customers found")).toBeInTheDocument();
  });

  it("passes className to the frame and the ref to the input, and hydrates", async () => {
    const ref = createRef<HTMLInputElement>();
    const rendered = render(
      <RecordPicker<Customer> {...shared} ref={ref} className="opacity-50" />,
    );
    expect(ref.current).toBe(input());
    expect(rendered.container.querySelector("[data-slot=combobox-frame]")).toHaveClass(
      "opacity-50",
    );
    rendered.unmount();
    const tree = (
      <RecordPicker<Customer, true> {...shared} multiple knownRecords={all} defaultValue={["1"]} />
    );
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

  it("has no axe violations, closed and open", async () => {
    render(
      <RecordPicker<Customer, true>
        {...shared}
        multiple
        knownRecords={all}
        defaultValue={["1"]}
        getHref={({ href }) => href}
        onCreate={async () => null}
      />,
    );
    await expectNoA11yViolations(document.body);
    await type("o");
    await createRow("Create “o”");
    await expectNoA11yViolations(document.body);
  });
});
