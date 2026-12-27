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
