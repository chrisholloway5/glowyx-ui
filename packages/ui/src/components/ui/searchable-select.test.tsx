import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { frames } from "../../../test/frames.js";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  type ComboboxProps,
} from "./combobox.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  ComboboxFooter,
  ComboboxSearch,
  type ComboboxSearchProps,
  ComboboxTrigger,
  type ComboboxTriggerProps,
  ComboboxValue,
} from "./searchable-select.js";

const projects = ["Atlas", "Beacon", "Bridge", "Compass"];

function Project({
  trigger,
  search,
  footer = false,
  ...props
}: Partial<ComboboxProps<string>> & {
  trigger?: ComboboxTriggerProps;
  search?: ComboboxSearchProps;
  footer?: boolean;
}) {
  return (
    <Combobox items={projects} {...props}>
      <ComboboxTrigger aria-label="Project" placeholder="Choose a project" showClear {...trigger} />
      <ComboboxContent>
        <ComboboxSearch placeholder="Find a project" {...search} />
        <ComboboxEmpty>No project found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
        {footer && (
          <ComboboxFooter>
            <button type="button">New project</button>
            <button type="button">Archive</button>
          </ComboboxFooter>
        )}
      </ComboboxContent>
    </Combobox>
  );
}

function Labels(props: Partial<ComboboxProps<string, true>>) {
  return (
    <Combobox items={projects} multiple {...props}>
      <ComboboxTrigger aria-label="Labels" placeholder="None">
        <ComboboxValue>{(value: string[]) => `${value.length} labels`}</ComboboxValue>
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxSearch />
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

const theTrigger = () => screen.getByRole("combobox", { name: "Project" });
const theSearch = () => screen.findByPlaceholderText("Find a project");
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

afterEach(() => vi.useRealTimers());

describe("searchable select", () => {
  it("takes the focus to the search and back to the trigger", async () => {
    render(<Project />);
    await userEvent.click(theTrigger());
    const search = await theSearch();
    await waitFor(() => expect(search).toHaveFocus());
    expect(search).toHaveValue("");
    await userEvent.type(search, "co");
    expect(options()).toEqual(["Beacon", "Compass"]);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await closed();
    expect(theTrigger()).toHaveTextContent("Compass");
    expect(theTrigger()).toHaveFocus();
  });

  it("starts the search with a letter that is typed on the closed trigger", async () => {
    const onValueChange = vi.fn();
    render(<Project onValueChange={onValueChange} />);
    act(() => theTrigger().focus());
    await userEvent.keyboard("br");
    const search = await theSearch();
    expect(search).toHaveValue("br");
    expect(options()).toEqual(["Bridge"]);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("Bridge", expect.anything());
  });

  it("leaves shortcuts alone, and a trigger that is read-only or disabled", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Project onValueChange={onValueChange} />);
    act(() => theTrigger().focus());
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Project onValueChange={onValueChange} readOnly />);
    await userEvent.keyboard("b");
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Project onValueChange={onValueChange} disabled />);
    fireEvent.keyDown(theTrigger(), { key: "b" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("is empty on every opening, with the chosen entry highlighted", async () => {
    render(<Project defaultValue="Bridge" />);
    for (const _ of [1, 2]) {
      await userEvent.click(theTrigger());
      const search = await theSearch();
      expect(search).toHaveValue("");
      expect(options()).toEqual(projects);
      await waitFor(() =>
        expect(screen.getByRole("option", { name: "Bridge" })).toHaveAttribute("data-highlighted"),
      );
      await userEvent.type(search, "at");
      await userEvent.keyboard("{Escape}");
      await closed();
    }
    expect(theTrigger()).toHaveTextContent("Bridge");
  });

  it("chooses with Enter and does not submit, not even when nothing matches", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form id="order" onSubmit={onSubmit}>
        <Project name="project" form="order" />
        <button type="submit">Send</button>
      </form>,
    );
    act(() => theTrigger().focus());
    await userEvent.keyboard("zz");
    expect(await screen.findByText("No project found.")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.clear(await theSearch());
    await userEvent.keyboard("bea{Enter}");
    await closed();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(new FormData(document.forms[0]).get("project")).toBe("Beacon");
  });

  it("goes on into the footer with the arrow keys, and back", async () => {
    render(<Project footer />);
    act(() => theTrigger().focus());
    await userEvent.keyboard("co");
    const search = await theSearch();
    // The popup gives it the focus once more when it is drawn.
    await frames();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    const [create, archive] = within(screen.getByRole("dialog")).getAllByRole("button");
    expect(create).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(archive).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(search).toHaveFocus();
    // With no match there is only the footer to go to.
    await userEvent.keyboard("zz{ArrowDown}");
    expect(create).toHaveFocus();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows a value that is not in the list", () => {
    render(<Project value="Retired project" />);
    expect(theTrigger()).toHaveTextContent("Retired project");
  });

  it("reads the placeholder as a hint and not as the value", async () => {
    render(<Project trigger={{ "aria-describedby": "more" }} />);
    expect(theTrigger()).toHaveAccessibleDescription("Choose a project");
    await userEvent.keyboard("{Tab}at{Enter}");
    await closed();
    expect(theTrigger()).toHaveAttribute("aria-describedby", "more");
  });

  it("clears, and gives the focus back to the trigger without opening it", async () => {
    render(<Project defaultValue="Atlas" />);
    await userEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(theTrigger()).toHaveTextContent("Choose a project");
    expect(theTrigger()).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(screen.queryByRole("button")).toBeNull());
  });

  it("goes back to its default when the form resets, and keeps the focus", async () => {
    render(
      <form>
        <Project defaultValue="Atlas" />
      </form>,
    );
    act(() => theTrigger().focus());
    await userEvent.keyboard("br{Enter}");
    await closed();
    expect(theTrigger()).toHaveTextContent("Bridge");
    act(() => document.forms[0]?.reset());
    await waitFor(() => expect(theTrigger()).toHaveTextContent("Atlas"));
    await waitFor(() => expect(theTrigger()).toHaveFocus());
  });

  it("stands in a Field, which names it and says what is wrong", async () => {
    render(
      <Form>
        <Field name="project">
          <FieldLabel>Project</FieldLabel>
          <Project required trigger={{ "aria-label": undefined }} />
          <FieldDescription>Where the hours go.</FieldDescription>
          <FieldError match="valueMissing">Choose one.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(theTrigger()).toHaveAccessibleDescription(/Where the hours go\./);
    expect(theTrigger()).toHaveAccessibleDescription(/Choose a project/);
    expect(theTrigger()).toHaveAttribute("aria-required", "true");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Choose one.")).toBeInTheDocument();
    expect(theTrigger()).toBeInvalid();
    expect(theTrigger()).toHaveFocus();
    expect(theTrigger().parentElement).toHaveAttribute("data-invalid");
    await userEvent.keyboard("{ArrowDown}");
    expect(await screen.findByRole("dialog", { name: "Project" })).toBeInTheDocument();
  });

  it("draws several values as its owner likes, and stays open while they are chosen", async () => {
    render(<Labels />);
    const trigger = screen.getByRole("combobox", { name: "Labels" });
    expect(trigger).toHaveTextContent("None");
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("option", { name: "Atlas" }));
    await userEvent.click(screen.getByRole("option", { name: "Beacon" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(trigger).toHaveTextContent("2 labels");
  });

  it("is any other button with render, without a frame, and opens the same way", async () => {
    render(<Project trigger={{ render: <button type="button" className="chip" /> }} />);
    expect(theTrigger()).toHaveClass("chip");
    expect(document.querySelector("[data-slot=combobox-frame]")).toBeNull();
    act(() => theTrigger().focus());
    await userEvent.keyboard("at");
    expect(await theSearch()).toHaveValue("at");
  });

  it("says how many results there are once people stop typing, and nothing when there are none", async () => {
    render(<Project />);
    await userEvent.click(theTrigger());
    const search = await theSearch();
    vi.useFakeTimers();
    const said = () => document.querySelector("[data-slot=combobox-results]")?.textContent;
    fireEvent.input(search, { target: { value: "b" } });
    act(() => void vi.advanceTimersByTime(500));
    fireEvent.input(search, { target: { value: "be" } });
    act(() => void vi.advanceTimersByTime(500));
    expect(said()).toBe("");
    act(() => void vi.advanceTimersByTime(500));
    expect(said()).toBe("1 result");
    fireEvent.input(search, { target: { value: "bez" } });
    act(() => void vi.advanceTimersByTime(1000));
    expect(said()).toBe("");
  });

  it("gives its refs and names its popup", async () => {
    const trigger = createRef<HTMLButtonElement>();
    const search = createRef<HTMLInputElement>();
    render(
      <Combobox items={projects}>
        <ComboboxTrigger ref={trigger} aria-label="Project" />
        <ComboboxContent>
          <ComboboxSearch ref={search} aria-label="Find" />
        </ComboboxContent>
      </Combobox>,
    );
    expect(trigger.current).toBe(theTrigger());
    await userEvent.click(theTrigger());
    expect(await screen.findByRole("dialog", { name: "Find" })).toContainElement(search.current);
  });

  it("has no accessibility violations, closed and open", async () => {
    const { container } = render(<Project defaultValue="Atlas" footer />);
    await expectNoA11yViolations(container);
    await userEvent.click(theTrigger());
    await expectNoA11yViolations(await screen.findByRole("dialog"));
  });

  it("writes the value on a server", () => {
    expect(renderToString(<Project defaultValue="Atlas" />)).toContain("Atlas");
  });
});
