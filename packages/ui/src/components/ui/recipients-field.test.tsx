import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type Recipient, RecipientsField } from "./recipients-field.js";

const ana: Recipient = { name: "Ana Silva", address: "ana@example.com" };
const ben: Recipient = { name: "Ben Okoro", address: "ben@example.com" };
const cleo: Recipient = { name: "Cleo Marin", address: "cleo@other.org" };
const design: Recipient = {
  name: "Design",
  address: "design@example.com",
  members: [ana, ben],
};

const box = (name = "To") => screen.getByRole<HTMLInputElement>("combobox", { name });
const chips = (line = "to") =>
  [...document.querySelectorAll(`[data-line=${line}] [data-slot=recipients-field-chip]`)].map(
    (chip) => chip.getAttribute("data-address"),
  );
const chip = (name: RegExp) => screen.getByRole("button", { name });
const paste = async (text: string) => {
  await userEvent.click(box());
  await userEvent.paste(text);
};
const spoken = () => waitFor(() => expect(document.body).toHaveTextContent(/Added|moved|already/));

describe("RecipientsField", () => {
  it("makes chips of a paste with names, quotes, semicolons and line ends, and says it once", async () => {
    const onValueChange = vi.fn();
    render(<RecipientsField onValueChange={onValueChange} />);
    await paste('"Silva, Ana" <ana@example.com>; ben@example.com\nCleo,');
    expect(chips()).toEqual(["ana@example.com", "ben@example.com", "Cleo"]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toEqual({ reason: "paste" });
    await waitFor(() =>
      expect(document.body).toHaveTextContent("Added 3 addresses, 1 isn't an address"),
    );
    expect(chip(/^Cleo, not an address$/)).toBeInTheDocument();
  });

  it("takes what was typed at Enter, at a comma and on leaving", async () => {
    render(<RecipientsField />);
    await userEvent.type(box(), "a@x.de{Enter}b@x.de,c@x.de");
    expect(chips()).toEqual(["a@x.de", "b@x.de"]);
    await userEvent.tab();
    expect(chips()).toEqual(["a@x.de", "b@x.de", "c@x.de"]);
  });

  it("doesn't add somebody twice, on whichever line, and says where they are", async () => {
    render(<RecipientsField defaultValue={{ cc: [ana] }} />);
    await userEvent.type(box(), "ANA@example.com{Enter}");
    expect(chips()).toEqual([]);
    await waitFor(() => expect(document.body).toHaveTextContent("is in Copy already"));
    expect(document.querySelector("[data-flashing]")).not.toBeNull();
  });

  it("goes among the chips with the arrows, and removes with Delete", async () => {
    render(<RecipientsField defaultValue={{ to: [ana, ben, cleo] }} />);
    await userEvent.click(box());
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(chip(/^Ben Okoro/)).toHaveFocus();
    await userEvent.keyboard("{Delete}");
    expect(chips()).toEqual(["ana@example.com", "cleo@other.org"]);
    expect(chip(/^Cleo Marin/)).toHaveFocus();
  });

  it("puts a chip back into the box with Enter", async () => {
    render(<RecipientsField defaultValue={{ to: [ana] }} />);
    await userEvent.click(box());
    await userEvent.keyboard("{Backspace}{Enter}");
    expect(box()).toHaveValue("Ana Silva <ana@example.com>");
    expect(box()).toHaveFocus();
    expect(chips()).toEqual([]);
  });

  it("moves a chip with its menu to a line that was hidden, and the focus goes with it", async () => {
    render(<RecipientsField defaultValue={{ to: [ana, ben] }} />);
    chip(/^Ana Silva/).focus();
    await userEvent.keyboard("{F2}");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Move to Hidden copy" }));
    expect(chips("bcc")).toEqual(["ana@example.com"]);
    expect(chips()).toEqual(["ben@example.com"]);
    await waitFor(() => expect(chip(/^Ana Silva/)).toHaveFocus());
    await spoken();
  });

  it("keeps the focus in the line when the menu takes its chip away", async () => {
    render(<RecipientsField defaultValue={{ to: [ana, ben] }} />);
    chip(/^Ana Silva/).focus();
    await userEvent.keyboard("{F2}");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await waitFor(() => expect(chip(/^Ben Okoro/)).toHaveFocus());
    await userEvent.keyboard("{F2}");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await waitFor(() => expect(box()).toHaveFocus());
  });

  it("takes one chip only for a key that is held", () => {
    render(<RecipientsField defaultValue={{ to: [ana, ben] }} />);
    chip(/^Ana Silva/).focus();
    fireEvent.keyDown(chip(/^Ana Silva/), { key: "Delete", repeat: true });
    fireEvent.keyDown(chip(/^Ana Silva/), { key: "Backspace", repeat: true });
    expect(chips()).toEqual(["ana@example.com", "ben@example.com"]);
  });

  it("offers no change while disabled or read only", () => {
    for (const fixed of [{ disabled: true }, { readOnly: true }]) {
      const { unmount } = render(<RecipientsField defaultValue={{ to: [ana] }} {...fixed} />);
      expect(screen.queryByRole("button", { name: /^Remove|^Copy$/ })).toBeNull();
      chip(/^Ana Silva/).focus();
      fireEvent.keyDown(chip(/^Ana Silva/), { key: "Delete" });
      fireEvent.keyDown(chip(/^Ana Silva/), { key: "F2" });
      expect(chips()).toEqual(["ana@example.com"]);
      expect(screen.queryByRole("menu")).toBeNull();
      unmount();
    }
  });

  it("closes a chip's menu when the field can't change any more", async () => {
    const tree = (readOnly: boolean) => (
      <RecipientsField defaultValue={{ to: [ana] }} readOnly={readOnly} />
    );
    const { rerender } = render(tree(false));
    chip(/^Ana Silva/).focus();
    await userEvent.keyboard("{F2}");
    await screen.findByRole("menu");
    rerender(tree(true));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("flashes the one who is there already, and stops again", () => {
    vi.useFakeTimers();
    const { unmount } = render(<RecipientsField defaultValue={{ to: [ana] }} />);
    fireEvent.change(box(), { target: { value: "ana@example.com" } });
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(document.querySelectorAll("[data-flashing]")).toHaveLength(1);
    act(() => vi.advanceTimersByTime(899));
    expect(document.querySelectorAll("[data-flashing]")).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(document.querySelectorAll("[data-flashing]")).toHaveLength(0);
    unmount();
    vi.useRealTimers();
  });

  it("says only what happened", async () => {
    const onValueChange = vi.fn();
    const said = () => document.querySelector("[aria-live]")?.textContent ?? "";
    render(<RecipientsField max={2} defaultValue={{ to: [ana] }} onValueChange={onValueChange} />);
    await userEvent.type(box(), "ana@example.com{Enter}");
    await waitFor(() =>
      expect(document.body).toHaveTextContent("ana@example.com is in To already"),
    );
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.body).not.toHaveTextContent(/Added|at most/);
    await userEvent.type(box(), "one@x.de{Enter}");
    expect(onValueChange.mock.calls[0]?.[1]).toEqual({ reason: "add" });
    await waitFor(() => expect(document.body).toHaveTextContent("Added 1 address"));
    expect(document.body).not.toHaveTextContent(/at most|already|isn't/);
    await userEvent.type(box(), "two@x.de{Enter}");
    await waitFor(() => expect(document.body).toHaveTextContent(/at most/));
    expect(said()).not.toMatch(/Added/);
  });

  it("counts a group as no wrong address", async () => {
    render(<RecipientsField load={async () => ({ items: [{ ...design, address: "design" }] })} />);
    await userEvent.type(box(), "des");
    await userEvent.click(await screen.findByRole("option", { name: /Design/ }));
    await waitFor(() => expect(document.body).toHaveTextContent("Added 1 address"));
    expect(document.body).not.toHaveTextContent("isn't an address");
  });

  it("names a chip without a name by its address when it says that it went", async () => {
    render(<RecipientsField defaultValue={{ to: [{ address: "solo@x.de" }] }} />);
    chip(/^solo@x.de/).focus();
    await userEvent.keyboard("{Delete}");
    await waitFor(() => expect(document.body).toHaveTextContent("solo@x.de removed"));
  });

  it("goes to the chip before when the last one goes, and leaves a focus that is elsewhere", async () => {
    render(
      <>
        <RecipientsField defaultValue={{ to: [ana, ben, cleo] }} />
        <button type="button">Elsewhere</button>
      </>,
    );
    chip(/^Cleo Marin/).focus();
    await userEvent.keyboard("{Delete}");
    await waitFor(() => expect(chip(/^Ben Okoro/)).toHaveFocus());
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    elsewhere.focus();
    fireEvent.click(screen.getByRole("button", { name: "Remove Ana Silva", hidden: true }));
    expect(chips()).toEqual(["ben@example.com"]);
    expect(elsewhere).toHaveFocus();
  });

  it("leaves what is typed alone while a chip is pressed away", () => {
    render(<RecipientsField defaultValue={{ to: [ana, ben] }} />);
    box().focus();
    fireEvent.click(screen.getByRole("button", { name: "Remove Ana Silva", hidden: true }));
    expect(box()).toHaveFocus();
  });

  it("keeps a line that was moved to open when it is empty again", async () => {
    render(<RecipientsField defaultValue={{ to: [ana, ben] }} />);
    for (const [who, line, key] of [
      [/^Ana Silva/, "Copy", "cc"],
      [/^Ben Okoro/, "Hidden copy", "bcc"],
    ] as const) {
      chip(who).focus();
      await userEvent.keyboard("{F2}");
      await userEvent.click(await screen.findByRole("menuitem", { name: `Move to ${line}` }));
      await waitFor(() => expect(chip(who)).toHaveFocus());
      await userEvent.keyboard("{Delete}");
      expect(chips(key)).toEqual([]);
      expect(box(line)).toBeInTheDocument();
    }
  });

  it("opens an empty line at its button and goes there", async () => {
    render(<RecipientsField />);
    await userEvent.click(screen.getByRole("button", { name: "Hidden copy" }));
    expect(box("Hidden copy")).toHaveFocus();
    expect(screen.queryByRole("combobox", { name: "Copy" })).toBeNull();
  });

  it("makes no change of a chip that is dropped on its own line", () => {
    const onValueChange = vi.fn();
    render(<RecipientsField defaultValue={{ to: [ana, ben] }} onValueChange={onValueChange} />);
    const dataTransfer = { setData: vi.fn(), getData: () => "" };
    const first = document.querySelector("[data-address]") as Element;
    fireEvent.dragStart(first, { dataTransfer });
    fireEvent.drop(document.querySelector("[data-slot=recipients-field-frame]") as Element, {
      dataTransfer,
    });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("can't take a group apart into its text", async () => {
    const onValueChange = vi.fn();
    render(<RecipientsField defaultValue={{ to: [design] }} onValueChange={onValueChange} />);
    chip(/^Design/).focus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(box()).toHaveValue("");
  });

  it("takes a group apart within the most, and goes to the first of them", async () => {
    render(<RecipientsField max={2} defaultValue={{ to: [design] }} />);
    chip(/^Design/).focus();
    await userEvent.keyboard("{F2}");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Take the group apart" }));
    expect(chips()).toEqual(["ana@example.com", "ben@example.com"]);
    await waitFor(() => expect(chip(/^Ana Silva/)).toHaveFocus());
    await waitFor(() => expect(document.body).toHaveTextContent("Added 2 addresses"));
  });

  it("lets your own function say who is outside", () => {
    render(
      <RecipientsField
        inside={(one) => one.address === ben.address}
        defaultValue={{ to: [ana, ben] }}
      />,
    );
    expect(chip(/^Ana Silva.*outside/)).toBeInTheDocument();
    expect(chip(/^Ben Okoro/)).not.toHaveAccessibleName(/outside/);
  });

  it("shows a button only for a line that is hidden and is yours to show", async () => {
    const buttons = () =>
      screen.queryAllByRole("button", { name: /^(Copy|Hidden copy)$/ }).map((b) => b.textContent);
    const view = render(<RecipientsField />);
    expect(buttons()).toEqual(["Copy", "Hidden copy"]);
    await userEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(box("Copy")).toHaveFocus();
    expect(buttons()).toEqual(["Hidden copy"]);
    view.unmount();
    for (const [props, left] of [
      [{ showCc: false }, ["Hidden copy"]],
      [{ showBcc: false }, ["Copy"]],
      [{ showCc: false, showBcc: false }, []],
      [{ defaultShowCc: true, defaultShowBcc: true }, []],
    ] as const) {
      const shown = render(<RecipientsField {...props} />);
      expect(buttons()).toEqual(left);
      expect(document.querySelectorAll("[data-slot=recipients-field-more-lines]")).toHaveLength(
        left.length > 0 ? 1 : 0,
      );
      shown.unmount();
    }
  });

  it("opens the menu at F2 and the menu key, and removes at Backspace", async () => {
    render(<RecipientsField defaultValue={{ to: [ana, ben] }} />);
    for (const key of ["F2", "ContextMenu"]) {
      chip(/^Ana Silva/).focus();
      fireEvent.keyDown(chip(/^Ana Silva/), { key });
      await screen.findByRole("menu");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    }
    chip(/^Ana Silva/).focus();
    await userEvent.keyboard("x");
    expect(screen.queryByRole("menu")).toBeNull();
    await userEvent.keyboard("{Backspace}");
    expect(chips()).toEqual(["ben@example.com"]);
  });

  it("walks on to the next chip and then into the box, mirrored right to left", async () => {
    for (const [dir, on] of [
      ["ltr", "{ArrowRight}"],
      ["rtl", "{ArrowLeft}"],
    ] as const) {
      const view = render(
        <div style={{ direction: dir }}>
          <RecipientsField defaultValue={{ to: [ana, ben] }} />
        </div>,
      );
      chip(/^Ana Silva/).focus();
      await userEvent.keyboard(on);
      expect(chip(/^Ben Okoro/)).toHaveFocus();
      await userEvent.keyboard(on);
      expect(box()).toHaveFocus();
      view.unmount();
    }
  });

  it("shows no suggestions without somebody to suggest, and closes them after a choice", async () => {
    const view = render(<RecipientsField />);
    await userEvent.type(box(), "an");
    expect(box()).toHaveAttribute("aria-expanded", "false");
    view.unmount();
    const load = vi.fn(async ({ query }: { query: string }) => ({
      items: query === "an" ? [ana] : [],
    }));
    render(<RecipientsField load={load} />);
    await userEvent.type(box(), "zz");
    await waitFor(() => expect(load).toHaveBeenCalled());
    expect(box()).toHaveAttribute("aria-expanded", "false");
    await userEvent.clear(box());
    await userEvent.type(box(), "an");
    await userEvent.click(await screen.findByRole("option", { name: /Ana Silva/ }));
    expect(chips()).toEqual(["ana@example.com"]);
    expect(box()).toHaveValue("");
    expect(box()).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("acts on the chip its menu was opened for, though the list was sorted again", async () => {
    const onValueChange = vi.fn();
    const tree = (to: Recipient[]) => (
      <RecipientsField value={{ to }} onValueChange={onValueChange} />
    );
    const { rerender } = render(tree([ana, ben]));
    chip(/^Ana Silva/).focus();
    await userEvent.keyboard("{F2}");
    await screen.findByRole("menu");
    rerender(tree([ben, ana]));
    await userEvent.click(screen.getByRole("menuitem", { name: "Remove" }));
    expect(onValueChange.mock.calls[0]?.[0].to).toEqual([ben]);
  });

  it("closes the menu and goes to the box when somebody else takes its chip", async () => {
    const { rerender } = render(<RecipientsField value={{ to: [ana, ben] }} />);
    chip(/^Ana Silva/).focus();
    await userEvent.keyboard("{F2}");
    await screen.findByRole("menu");
    rerender(<RecipientsField value={{ to: [ben] }} />);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(box()).toHaveFocus());
  });

  it("keeps the focus when new props take or sort the chips", async () => {
    const { rerender } = render(<RecipientsField value={{ to: [ana, ben] }} />);
    chip(/^Ana Silva/).focus();
    rerender(<RecipientsField value={{ to: [ben, ana] }} />);
    expect(chip(/^Ana Silva/)).toHaveFocus();
    rerender(<RecipientsField value={{ to: [ben] }} />);
    await waitFor(() => expect(box()).toHaveFocus());
  });

  it("moves a chip that is dropped on another line", () => {
    render(<RecipientsField defaultValue={{ to: [ana] }} defaultShowCc />);
    const data = new Map<string, string>();
    const dataTransfer = {
      setData: (kind: string, text: string) => data.set(kind, text),
      getData: (kind: string) => data.get(kind) ?? "",
      get types() {
        return [...data.keys()];
      },
    };
    const dragged = document.querySelector("[data-slot=recipients-field-chip]") as Element;
    fireEvent.dragStart(dragged, { dataTransfer });
    fireEvent.drop(
      document.querySelector("[data-line=cc] [data-slot=recipients-field-frame]") as Element,
      { dataTransfer },
    );
    expect(chips("cc")).toEqual(["ana@example.com"]);
  });

  it("takes a group apart and leaves out who is there already", async () => {
    render(<RecipientsField defaultValue={{ to: [design], cc: [ben] }} />);
    chip(/^Design, design@example.com, group of 2/).focus();
    await userEvent.keyboard("{F2}");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Take the group apart" }));
    expect(chips()).toEqual(["ana@example.com"]);
    expect(chips("cc")).toEqual(["ben@example.com"]);
  });

  it("marks outsiders in words and counts them", () => {
    render(<RecipientsField inside={["example.com"]} defaultValue={{ to: [ana, cleo] }} />);
    expect(chip(/Cleo Marin, cleo@other.org, outside/)).toBeInTheDocument();
    expect(screen.getByText("1 person outside example.com")).toBeInTheDocument();
  });

  it("posts three lists, and no chip that isn't an address", () => {
    render(
      <form aria-label="Mail">
        <RecipientsField
          name={{ to: "to", cc: "cc", bcc: "bcc" }}
          defaultValue={{ to: [ana, { address: "Ben" }], cc: [ben], bcc: [cleo] }}
        />
      </form>,
    );
    expect([...new FormData(screen.getByRole<HTMLFormElement>("form"))]).toEqual([
      ["to", "ana@example.com"],
      ["cc", "ben@example.com"],
      ["bcc", "cleo@other.org"],
    ]);
  });

  it("keeps Hidden copy open while it holds somebody", () => {
    render(<RecipientsField defaultValue={{ bcc: [ana] }} />);
    expect(box("Hidden copy")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hidden copy" })).toBeNull();
  });

  it("stops at the most", async () => {
    render(<RecipientsField max={1} />);
    await paste("a@x.de, b@x.de");
    expect(chips()).toEqual(["a@x.de"]);
    await waitFor(() => expect(document.body).toHaveTextContent("You can add 1 at most."));
  });

  it("suggests from load and adds what is picked", async () => {
    render(<RecipientsField load={async () => ({ items: [ana] })} />);
    await userEvent.type(box(), "an");
    await userEvent.click(await screen.findByRole("option", { name: /Ana Silva/ }));
    expect(chips()).toEqual(["ana@example.com"]);
    expect(box()).toHaveValue("");
  });

  it("folds many chips away, and a letter draws none of them", async () => {
    const many = Array.from({ length: 200 }, (_, at) => ({ address: `p${at}@x.de` }));
    const name = vi.fn((_: string | undefined, address: string) => address);
    render(<RecipientsField defaultValue={{ to: many }} labels={{ chip: name }} />);
    expect(chips()).toHaveLength(20);
    expect(screen.getByRole("button", { name: "and 180 more" })).toBeInTheDocument();
    await userEvent.click(box());
    expect(chips()).toHaveLength(200);
    name.mockClear();
    await userEvent.keyboard("abc");
    expect(name).not.toHaveBeenCalled();
  });

  it("changes nothing when read only", () => {
    render(<RecipientsField readOnly defaultValue={{ to: [ana] }} />);
    expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
    expect(box()).toHaveAttribute("readonly");
  });

  it("passes className, ref and other props to the root, and hydrates", async () => {
    const ref = createRef<HTMLDivElement>();
    const rendered = render(<RecipientsField ref={ref} className="opacity-50" data-test="x" />);
    expect(ref.current).toBe(rendered.container.firstElementChild);
    expect(ref.current).toHaveClass("opacity-50");
    expect(ref.current).toHaveAttribute("data-test", "x");
    rendered.unmount();
    const tree = <RecipientsField defaultValue={{ to: [ana], bcc: [ben] }} />;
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

  it("has no axe violations", async () => {
    render(
      <RecipientsField
        inside={["example.com"]}
        defaultValue={{ to: [design, cleo, { address: "Ben" }] }}
      />,
    );
    await expectNoA11yViolations(document.body);
  });
});
