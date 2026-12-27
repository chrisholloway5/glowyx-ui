import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AsyncOptionsPage } from "../../hooks/use-async-options.js";
import { Field, FieldLabel } from "./field.js";
import { type Institution, InstitutionPicker } from "./institution-picker.js";

const north: Institution = { id: "n", name: "Northfield College", town: "Leeds" };
const eth: Institution = { id: "e", name: "ETH", town: "Zürich" };
const tu: Institution = { id: "t", name: "Technical University", short: "TU", town: "Berlin" };
const stu: Institution = { id: "s", name: "Stuttgart School of Art" };
const all = [north, eth, stu, tu];

const shared = { institutions: all, "aria-label": "School" };
const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "School" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const choose = async (name: RegExp) => {
  await userEvent.click(input());
  await userEvent.click(await screen.findByRole("option", { name }));
};
const click = () => vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("InstitutionPicker", () => {
  it("finds by town without accents, and puts a short name first", async () => {
    render(<InstitutionPicker {...shared} />);
    await userEvent.click(input());
    await userEvent.keyboard("zurich");
    await waitFor(() => expect(options()).toHaveLength(1));
    expect(options()[0]).toContain("ETH, Zürich");
    await userEvent.clear(input());
    await userEvent.keyboard("tu");
    await waitFor(() => expect(options()[0]).toContain("Technical University"));
  });

  it("draws only a page of 5,000 given ones", async () => {
    const many = Array.from({ length: 5000 }, (_, at) => ({ id: `${at}`, name: `School ${at}` }));
    render(<InstitutionPicker institutions={many} aria-label="School" />);
    await userEvent.click(input());
    await userEvent.keyboard("school");
    await waitFor(() => expect(screen.getAllByRole("option").length).toBeGreaterThan(0));
    expect(screen.getAllByRole("option").length).toBeLessThanOrEqual(20);
  });

  it("reads name, short name and town", async () => {
    render(<InstitutionPicker {...shared} />);
    await userEvent.click(input());
    await waitFor(() => expect(options()).toHaveLength(4));
    expect(options()[3]).toContain("Technical University, TU, Berlin");
  });

  it("goes to the sign-in of the chosen one, says so, and stops on the way back", async () => {
    const pressed = click();
    const onValueChange = vi.fn();
    render(
      <InstitutionPicker
        {...shared}
        getHref={({ id }) => `/sign-in/${id}`}
        onValueChange={onValueChange}
      />,
    );
    await choose(/Northfield/);
    expect(onValueChange).toHaveBeenCalledWith(north);
    expect(pressed).toHaveBeenCalledTimes(1);
    expect((pressed.mock.contexts[0] as HTMLAnchorElement).pathname).toBe("/sign-in/n");
    expect(screen.getByText("Going to Northfield College")).toBeInTheDocument();
    await waitFor(() => expect(input()).toHaveValue(""));
    act(() => void window.dispatchEvent(new Event("pageshow")));
    expect(screen.queryByText("Going to Northfield College")).toBeNull();
  });

  it("goes nowhere for an address that runs a script", async () => {
    const pressed = click();
    render(<InstitutionPicker {...shared} getHref={() => "javascript:alert(1)"} />);
    await choose(/Northfield/);
    expect(pressed).not.toHaveBeenCalled();
  });

  it("remembers ids and names only, the last first, up to the most", async () => {
    render(<InstitutionPicker {...shared} rememberKey="school" rememberMax={2} />);
    await choose(/Northfield/);
    await choose(/ETH/);
    await choose(/Stuttgart/);
    await waitFor(() => expect(JSON.stringify({ ...localStorage })).not.toContain("Northfield"));
    expect(JSON.stringify({ ...localStorage })).not.toContain("Leeds");
    const list = screen.getByRole("list", { name: "Used on this device" });
    expect([...list.querySelectorAll("bdi")].map((b) => b.textContent)).toEqual([
      "Stuttgart School of Art",
      "ETH",
    ]);
  });

  it("forgets one, and moves the focus to the next one and at last to the field", async () => {
    render(<InstitutionPicker {...shared} rememberKey="school" getHref={({ id }) => `#${id}`} />);
    click();
    await choose(/Northfield/);
    await choose(/ETH/);
    await userEvent.click(screen.getByRole("button", { name: "Forget ETH" }));
    expect(screen.getByRole("link", { name: "Northfield College" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Forget Northfield College" }));
    expect(input()).toHaveFocus();
    expect(screen.queryByRole("list", { name: "Used on this device" })).toBeNull();
  });

  it("shows what to do when nothing is found", async () => {
    render(<InstitutionPicker {...shared} notListed={<a href="/help">Ask us to add it</a>} />);
    await userEvent.click(input());
    expect(screen.queryByRole("link", { name: "Ask us to add it" })).toBeNull();
    await userEvent.keyboard("qqq");
    expect(await screen.findByText("Ask us to add it")).toBeInTheDocument();
  });

  it("draws the same on a server as before it has woken", async () => {
    const before = render(<InstitutionPicker {...shared} rememberKey="school" />);
    await choose(/Northfield/);
    before.unmount();
    const tree = <InstitutionPicker {...shared} rememberKey="school" />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(tree);
    expect(host.querySelector("ul")).toBeNull();
    document.body.append(host);
    const error = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(host, <StrictMode>{tree}</StrictMode>));
    expect(error).not.toHaveBeenCalled();
    await waitFor(() => expect(host).toHaveTextContent("Used on this device"));
    act(() => root.unmount());
    host.remove();
  });

  it("passes className to the root and the ref to the input", () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(
      <InstitutionPicker {...shared} ref={ref} className="opacity-50" />,
    );
    expect(ref.current).toBe(input());
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("has no axe violations, open and with one remembered", async () => {
    render(
      <Field>
        <FieldLabel>School</FieldLabel>
        <InstitutionPicker institutions={all} rememberKey="school" />
      </Field>,
    );
    await choose(/ETH/);
    await userEvent.click(input());
    await waitFor(() => expect(options()).toHaveLength(4));
    await expectNoA11yViolations(document.body);
  });

  it("marks what is typed now", async () => {
    render(<InstitutionPicker {...shared} />);
    await userEvent.click(input());
    await userEvent.keyboard("nor");
    await waitFor(() => expect(document.querySelector("mark")).toHaveTextContent(/^Nor$/));
    await userEvent.keyboard("th");
    await waitFor(() => expect(document.querySelector("mark")).toHaveTextContent(/^North$/));
    await userEvent.keyboard("{Backspace}{Backspace}");
    await waitFor(() => expect(document.querySelector("mark")).toHaveTextContent(/^Nor$/));
  });

  it("takes the way out away when something is found again", async () => {
    render(<InstitutionPicker {...shared} notListed={<a href="/help">Ask us</a>} />);
    await userEvent.click(input());
    await userEvent.keyboard("nor");
    await waitFor(() => expect(options()).toHaveLength(1));
    await userEvent.keyboard("q");
    await screen.findByText("Ask us");
    await userEvent.keyboard("{Backspace}");
    await waitFor(() => expect(options()).toHaveLength(1));
    expect(screen.queryByText("Ask us")).toBeNull();
  });

  it("heeds no old answer that found nothing", async () => {
    const answers = new Map<string, (v: AsyncOptionsPage<Institution>) => void>();
    render(
      <InstitutionPicker
        aria-label="School"
        delay={0}
        load={({ query }) => new Promise((r) => answers.set(query, r))}
        notListed={<a href="/help">Ask us</a>}
      />,
    );
    await userEvent.click(input());
    await userEvent.keyboard("q");
    await waitFor(() => expect(answers.has("q")).toBe(true));
    await userEvent.keyboard("{Backspace}n");
    await waitFor(() => expect(answers.has("n")).toBe(true));
    await act(async () => answers.get("n")?.({ items: [north] }));
    await act(async () => answers.get("q")?.({ items: [] }));
    expect(screen.queryByText("Ask us")).toBeNull();
  });

  it("searches another list when the app gives one, and keeps the focus", async () => {
    const { rerender } = render(<InstitutionPicker {...shared} institutions={[]} />);
    await userEvent.click(input());
    await screen.findByText("Nothing found", { ignore: "[aria-hidden]" }).catch(() => {});
    rerender(<InstitutionPicker {...shared} />);
    await waitFor(() => expect(options()).toHaveLength(4));
    expect(input()).toHaveFocus();
    rerender(<InstitutionPicker {...shared} institutions={[eth]} />);
    await waitFor(() => expect(options()).toHaveLength(1));
    // The same ones in a new list change nothing.
    await userEvent.keyboard("e");
    rerender(<InstitutionPicker {...shared} institutions={[{ ...eth }]} />);
    expect(input()).toHaveValue("e");
  });

  it("says nothing of going when a link opens in another tab", async () => {
    render(<InstitutionPicker {...shared} rememberKey="s" getHref={({ id }) => `#${id}`} />);
    click();
    await userEvent.click(input());
    await userEvent.click(await screen.findByRole("option", { name: /ETH/ }));
    act(() => void window.dispatchEvent(new Event("pageshow")));
    vi.restoreAllMocks();
    fireEvent.click(screen.getByRole("link", { name: "ETH" }), { ctrlKey: true });
    expect(screen.queryByText("Going to ETH")).toBeNull();
  });

  it("says nothing of going when the page only jumps", async () => {
    render(<InstitutionPicker {...shared} getHref={({ id }) => `#${id}`} />);
    await userEvent.click(input());
    await userEvent.click(await screen.findByRole("option", { name: /ETH/ }));
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(screen.queryByText("Going to ETH")).toBeNull();
  });

  it("goes to no sign-in while Enter is held on Forget", async () => {
    const pressed = vi.fn((event: Event) => event.preventDefault());
    render(<InstitutionPicker {...shared} rememberKey="s" getHref={({ id }) => `/in/${id}`} />);
    const spy = click();
    for (const name of [/ETH/, /North/]) {
      await userEvent.click(input());
      await userEvent.click(await screen.findByRole("option", { name }));
    }
    spy.mockRestore();
    screen.getByRole("button", { name: "Forget Northfield College" }).focus();
    document.addEventListener("click", pressed);
    await userEvent.keyboard("{Enter}");
    pressed.mockClear();
    const link = screen.getByRole("link", { name: "ETH" });
    expect(link).toHaveFocus();
    const went = fireEvent.keyDown(link, { key: "Enter", repeat: true });
    expect(went).toBe(false);
    document.removeEventListener("click", pressed);
  });

  it("shows no more than the most when that becomes less", async () => {
    localStorage.setItem("s", JSON.stringify([]));
    localStorage.clear();
    const { rerender } = render(<InstitutionPicker {...shared} rememberKey="s" />);
    for (const name of [/ETH/, /North/, /Tech/]) {
      await userEvent.click(input());
      await userEvent.click(await screen.findByRole("option", { name }));
    }
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    rerender(<InstitutionPicker {...shared} rememberKey="s" rememberMax={1} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("reads the country too, and a word that stands twice once", async () => {
    const city = { id: "l", name: "Lycée", town: "Luxembourg", country: "Luxembourg" };
    render(<InstitutionPicker {...shared} institutions={[city]} />);
    await userEvent.click(input());
    await waitFor(() => expect(options()).toHaveLength(1));
    expect(options()[0]).toMatch(/Lycée, Luxembourg$/);
  });
});
