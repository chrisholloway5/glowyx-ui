import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  ToolPicker,
  ToolPickerContent,
  ToolPickerGroup,
  ToolPickerItem,
  type ToolPickerItemProps,
  type ToolPickerProps,
  ToolPickerTrigger,
  type ToolPickerTriggerProps,
} from "./tool-picker.js";

const parts = [
  { value: "calendar.read", title: "Read events" },
  { value: "calendar.free", title: "Find a free time" },
  { value: "calendar.write", title: "Add events", writes: true },
];

type Props = ToolPickerProps & {
  trigger?: ToolPickerTriggerProps;
  calendar?: Partial<ToolPickerItemProps>;
};

function Picker({ trigger, calendar, ...props }: Props) {
  return (
    <ToolPicker {...props}>
      <ToolPickerTrigger {...trigger} />
      <ToolPickerContent>
        <ToolPickerGroup title="Search">
          <ToolPickerItem value="web" title="The web" description="Finds pages." />
          <ToolPickerItem value="files" title="Your files" />
        </ToolPickerGroup>
        <ToolPickerItem value="calendar" title="Calendar" tools={parts} {...calendar} />
      </ToolPickerContent>
    </ToolPicker>
  );
}

function setup(props: Props = {}) {
  const onValueChange = vi.fn();
  const view = render(<Picker onValueChange={onValueChange} {...props} />);
  const last = () => onValueChange.mock.calls.at(-1)?.[0];
  return { onValueChange, last, ...view };
}

const press = (role: "button" | "switch" | "checkbox", name: string | RegExp) =>
  userEvent.click(screen.getByRole(role, { name }));
const open = () => press("button", /^Tools/);

describe("ToolPicker", () => {
  it("stays open while things are switched, and says how many are on", async () => {
    const { last } = setup({ defaultValue: ["web"] });
    await userEvent.click(screen.getByRole("button", { name: "Tools, 1 on" }));
    expect(screen.getByRole("dialog", { name: "Tools" })).toBeVisible();
    await press("switch", "Your files");
    expect(last()).toEqual(["web", "files"]);
    await press("switch", "The web");
    expect(last()).toEqual(["files"]);
    expect(screen.getByRole("dialog", { name: "Tools" })).toBeVisible();
    expect(screen.getByRole("switch", { name: "The web" })).toHaveAccessibleDescription(
      /^Finds pages\.\s*$/,
    );
    await press("switch", "Your files");
    expect(screen.getByRole("button", { name: "Tools, none on", hidden: true })).toBeVisible();
  });

  it("takes an app whose parts are partly on to all of them, and then to none", async () => {
    const { last } = setup({ defaultValue: ["calendar.read"] });
    await open();
    const all = screen.getByRole("checkbox", { name: "Calendar" });
    expect(all).toBePartiallyChecked();
    expect(all).toHaveAccessibleDescription(/^1 of 3 on\s*$/);
    await userEvent.click(all);
    expect(last()).toEqual(parts.map(({ value }) => value));
    expect(all).toBeChecked();
    await userEvent.click(all);
    expect(last()).toEqual([]);

    await press("button", "What Calendar may do");
    await press("switch", "Add events");
    expect(last()).toEqual(["calendar.write"]);
    expect(screen.getByText("Can change")).toBeVisible();
  });

  it("switches a group by its checkbox", async () => {
    const { last } = setup({ defaultValue: ["web"] });
    await open();
    const all = screen.getByRole("checkbox", { name: "All of Search" });
    expect(all).toBePartiallyChecked();
    await userEvent.click(all);
    expect(last()).toEqual(["web", "files"]);
    await userEvent.click(all);
    expect(last()).toEqual([]);
  });

  it("keeps an id that isn't offered, and doesn't count it", async () => {
    const { last } = setup({ defaultValue: ["mail", "web"] });
    await userEvent.click(screen.getByRole("button", { name: "Tools, 1 on" }));
    await press("switch", "The web");
    expect(last()).toEqual(["mail"]);
    await press("switch", "Your files");
    expect(last()).toEqual(["mail", "files"]);
  });

  it("takes no more than max and says why", async () => {
    const { last } = setup({ max: 2, defaultValue: ["mail", "web"] });
    await open();
    expect(screen.queryByText(/At most/)).toBeNull();
    // As many of the three as there is room for.
    await press("checkbox", "Calendar");
    expect(last()).toEqual(["mail", "web", "calendar.read"]);
    expect(screen.getByText("At most 2 can be on. Switch one off first.")).toBeVisible();
    const files = screen.getByRole("switch", { name: "Your files" });
    expect(files).toHaveAttribute("aria-disabled", "true");
    expect(files).toHaveAccessibleDescription(/At most 2/);
    // Partly on and no room for more: off.
    await press("checkbox", "Calendar");
    expect(last()).toEqual(["mail", "web"]);
    expect(files).not.toHaveAttribute("aria-disabled", "true");
  });

  it("switches a tool on once connecting has worked, what it may change not", async () => {
    const onConnect = vi.fn();
    const { last, onValueChange, rerender } = setup({ calendar: { status: "connect", onConnect } });
    const to = (status: ToolPickerItemProps["status"]) =>
      rerender(<Picker onValueChange={onValueChange} calendar={{ status, onConnect }} />);
    await open();
    expect(screen.queryByRole("checkbox", { name: "Calendar" })).toBeNull();
    await press("button", "Connect Calendar");
    expect(onConnect).toHaveBeenCalledTimes(1);
    to("connecting");
    expect(screen.getByRole("button", { name: "Connect Calendar" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(onValueChange).not.toHaveBeenCalled();
    to("ready");
    expect(last()).toEqual(["calendar.read", "calendar.free"]);
    expect(onValueChange.mock.calls[0]?.[1]).toEqual({ reason: "connect" });
    // The button has gone, and its parts are there to be looked at.
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Calendar" })).toHaveFocus());
    expect(screen.getByRole("switch", { name: "Add events" })).not.toBeChecked();
  });

  it("doesn't switch on what couldn't be connected, or was given up", async () => {
    let answer = (_: boolean) => {};
    const onConnect = () => new Promise<boolean>((resolve) => (answer = resolve));
    const { onValueChange, rerender } = setup({ calendar: { status: "connect", onConnect } });
    const to = (status: ToolPickerItemProps["status"]) =>
      rerender(<Picker onValueChange={onValueChange} calendar={{ status, onConnect }} />);
    await open();
    await press("button", "Connect Calendar");
    await act(async () => answer(false));
    expect(screen.getByText("Couldn't connect.")).toBeVisible();
    const again = screen.getByRole("button", { name: "Connect again Calendar" });
    expect(again).toHaveAccessibleDescription(/Couldn't connect/);
    to("ready");
    expect(onValueChange).not.toHaveBeenCalled();

    to("connect");
    await userEvent.click(screen.getByRole("button", { name: /^Connect.*Calendar/ }));
    to("connecting");
    to("connect");
    to("ready");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps a tool on whose connection has ended, and says so", async () => {
    const onConnect = vi.fn();
    const { last } = setup({
      defaultValue: ["calendar.read"],
      calendar: { status: "connect", onConnect },
    });
    await userEvent.click(screen.getByRole("button", { name: "Tools, 1 on" }));
    expect(screen.getByText("The connection has ended.")).toBeVisible();
    await press("button", "Connect again Calendar");
    expect(onConnect).toHaveBeenCalled();
    await press("checkbox", "Calendar");
    expect(last()).toEqual([]);
    expect(screen.getByRole("button", { name: "Connect Calendar" })).toHaveFocus();
  });

  it("shows what is on as chips, each with a cross", async () => {
    const { last } = setup({
      trigger: { variant: "chips" },
      defaultValue: ["calendar.read", "web", "mail"],
    });
    const chips = screen.getByRole("group", { name: "Tools that are on" });
    expect(within(chips).getAllByRole("listitem")).toHaveLength(2);
    expect(within(chips).getByText("1/3")).toBeVisible();
    await press("button", "Switch off Calendar");
    expect(last()).toEqual(["web", "mail"]);
    expect(screen.getByRole("button", { name: "Switch off The web" })).toHaveFocus();
  });

  it("keeps a chip in its place when its tool changes", () => {
    const names = () => screen.getAllByRole("listitem").map((chip) => chip.textContent);
    const { rerender } = render(<Changing title="Notes" />);
    expect(names()).toEqual(["Notes", "Mail"]);
    rerender(<Changing title="My notes" />);
    expect(names()).toEqual(["My notes", "Mail"]);
  });

  it("follows an owner who refuses, and says that an answer runs", async () => {
    render(<Picker value={["web"]} running open />);
    await press("switch", "Your files");
    expect(screen.getByRole("switch", { name: "Your files" })).not.toBeChecked();
    expect(screen.getByText("Changes count from the next answer on.")).toBeVisible();
  });

  it("switches nothing while it is disabled, and can be read", async () => {
    const { onValueChange } = setup({ disabled: true, defaultValue: ["web"] });
    await open();
    await press("switch", "The web");
    expect(screen.getByRole("switch", { name: "The web" })).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("follows items that come and go, and renders on a server", async () => {
    render(<Growing />);
    expect(screen.getByRole("button", { name: "Tools, 1 on" })).toBeVisible();
    await userEvent.click(screen.getByText("Add"));
    expect(screen.getByRole("button", { name: "Tools, 2 on" })).toBeVisible();
    expect(renderToString(<Picker defaultValue={["web"]} />)).toContain("Tools, 1 on");
  });
});

function Changing({ title }: { title: string }) {
  return (
    <ToolPicker defaultValue={["notes", "mail"]}>
      <ToolPickerTrigger variant="chips" />
      <ToolPickerContent>
        <ToolPickerItem value="notes" title={title} />
        <ToolPickerItem value="mail" title="Mail" />
      </ToolPickerContent>
    </ToolPicker>
  );
}

function Growing() {
  const [more, setMore] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setMore(true)}>
        Add
      </button>
      <ToolPicker defaultValue={["a", "b"]}>
        <ToolPickerTrigger />
        <ToolPickerContent>
          <ToolPickerItem value="a" title="A" icon={<b />} />
          {more && <ToolPickerItem value="b" title="B" icon={<b />} />}
        </ToolPickerContent>
      </ToolPicker>
    </>
  );
}
