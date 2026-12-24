import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  ListDetail,
  ListDetailBack,
  type ListDetailBackProps,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailList,
  type ListDetailProps,
  useListDetail,
} from "./list-detail.js";

const letters = [
  { id: "berth", subject: "Your berth in June" },
  { id: "sail", subject: "The sail is ready" },
  { id: "keys", subject: "Keys for the shed" },
];

interface MailProps extends Partial<ListDetailProps> {
  first?: string | null;
  loading?: boolean;
  back?: ListDetailBackProps;
  below?: ReactNode;
}

function Mail({ first = null, loading, back, below, onOpenChange, ...props }: MailProps) {
  const [id, setId] = useState(first);
  const [there, setThere] = useState(letters);
  const letter = letters.find((each) => each.id === id);
  return (
    <ListDetail
      open={id !== null}
      onOpenChange={(open, details) => {
        if (!open) setId(null);
        onOpenChange?.(open, details);
      }}
      {...props}
    >
      <ListDetailList label="Letters">
        {there.map(({ id: each, subject }) => (
          <button type="button" key={each} onClick={() => setId(each)}>
            {subject}
          </button>
        ))}
      </ListDetailList>
      <ListDetailContent label="Letter" restoreKey={id ?? undefined} loading={loading}>
        <ListDetailBack {...back} />
        {letter && !loading ? <h2>{letter.subject}</h2> : <ListDetailEmpty>None</ListDetailEmpty>}
        <button type="button" onClick={() => setThere((all) => all.filter((x) => x.id !== id))}>
          Delete
        </button>
        <textarea aria-label="Answer" />
        {below}
      </ListDetailContent>
    </ListDetail>
  );
}

const entry = (name: string) => screen.getByRole("button", { name, hidden: true });
const region = (name: string) => screen.getByRole("region", { name, hidden: true });
const pane = (name: string) => region(name).parentElement as HTMLElement;

/** jsdom knows no container queries, so the test says what the styles would. */
let narrow: HTMLStyleElement | undefined;
function makeNarrow() {
  narrow = document.head.appendChild(document.createElement("style"));
  narrow.textContent = "[data-slot] { --glowyx-list-detail-narrow: 1 !important; }";
}

afterEach(() => {
  narrow?.remove();
  narrow = undefined;
});

describe("ListDetail with room for both", () => {
  it("shows both, and leaves the focus in the list", async () => {
    render(<Mail />);
    expect(screen.getByText("None")).toBeInTheDocument();
    await userEvent.click(entry("The sail is ready"));
    expect(screen.getByRole("heading", { name: "The sail is ready" })).toBeInTheDocument();
    expect(entry("The sail is ready")).toHaveFocus();
    expect(pane("Letters")).not.toHaveAttribute("inert");
    expect(pane("Letter")).not.toHaveAttribute("inert");
  });

  it("does nothing on Escape", async () => {
    const onOpenChange = vi.fn();
    render(<Mail first="sail" onOpenChange={onOpenChange} />);
    screen.getByRole("button", { name: "Delete" }).focus();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("has a third column with a name of its own", () => {
    render(<Mail aside={<p>Since May</p>} labels={{ aside: "The sender" }} />);
    expect(region("The sender")).toHaveTextContent("Since May");
  });

  it("puts a line that can be dragged between the two", () => {
    render(<Mail resizable listWidth="16rem" labels={{ resize: "Resize the letters" }} />);
    expect(
      screen.getByRole("separator", { name: "Resize the letters", hidden: true }),
    ).toBeInTheDocument();
    expect(pane("Letters").style.flexBasis).toBe("256px");
  });
});

describe("ListDetail with room for one", () => {
  beforeEach(makeNarrow);

  it("takes the hidden one out of reach", async () => {
    render(<Mail />);
    expect(pane("Letter")).toHaveAttribute("inert");
    expect(pane("Letters")).not.toHaveAttribute("inert");
    await userEvent.click(entry("The sail is ready"));
    expect(pane("Letters")).toHaveAttribute("inert");
    expect(pane("Letter")).not.toHaveAttribute("inert");
  });

  it("moves the focus to the heading, and Back returns it to the entry one came from", async () => {
    const onOpenChange = vi.fn();
    render(<Mail onOpenChange={onOpenChange} />);
    await userEvent.click(entry("The sail is ready"));
    expect(screen.getByRole("heading", { name: "The sail is ready" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(entry("The sail is ready")).toHaveFocus();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
      false,
      expect.objectContaining({ reason: "back-press" }),
    );
  });

  it("goes to the list when that entry has gone", async () => {
    render(<Mail />);
    await userEvent.click(entry("Keys for the shed"));
    await userEvent.click(entry("Delete"));
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(region("Letters")).toHaveFocus();
  });

  it("goes back on Escape, but not out of a field", async () => {
    const onOpenChange = vi.fn();
    render(<Mail first="sail" onOpenChange={onOpenChange} />);
    screen.getByLabelText("Answer").focus();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();
    entry("Delete").focus();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
      false,
      expect.objectContaining({ reason: "escape-key" }),
    );
  });

  it("keeps the dialog around it open on Escape, until it is back at the list", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Post</DialogTitle>
          <Mail first="sail" />
        </DialogContent>
      </Dialog>,
    );
    entry("Delete").focus();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Post" })).toBeInTheDocument();
    expect(entry("Your berth in June").closest("[inert]")).toBeNull();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("passes by a heading that isn't drawn", async () => {
    render(
      <ListDetail>
        <ListDetailList label="Letters">
          <Opener />
        </ListDetailList>
        <ListDetailContent label="Letter">
          <h2 style={{ display: "none" }}>For wide screens</h2>
          <h3>The sail is ready</h3>
        </ListDetailContent>
      </ListDetail>,
    );
    await userEvent.click(entry("narrow, closed"));
    expect(screen.getByRole("heading", { name: "The sail is ready" })).toHaveFocus();
  });

  it("opens a deep link at once, without a slide and without taking the focus", () => {
    render(<Mail first="sail" />);
    expect(pane("Letters")).toHaveAttribute("data-away");
    expect(pane("Letter").className).not.toContain("transition-");
    expect(document.body).toHaveFocus();
  });

  it("slides only while it changes", async () => {
    render(<Mail />);
    await userEvent.click(entry("The sail is ready"));
    expect(pane("Letter").className).toContain("transition-[translate]");
    expect(pane("Letters").className).toContain("transition-[translate,visibility]");
    await waitFor(() => expect(pane("Letter").className).not.toContain("transition-"));
  });

  it("waits with the focus for the heading of an entry that is on its way", async () => {
    const { rerender } = render(<Mail loading />);
    await userEvent.click(entry("The sail is ready"));
    expect(region("Letter")).toHaveFocus();
    expect(region("Letter")).toHaveAttribute("aria-busy", "true");
    rerender(<Mail loading={false} />);
    expect(screen.getByRole("heading", { name: "The sail is ready" })).toHaveFocus();
  });

  it("leaves the address to a Back that is a link", async () => {
    const onOpenChange = vi.fn();
    // biome-ignore lint/a11y/useAnchorContent: Back gives it its words
    const back = { label: "All letters", render: <a href="#letters" /> };
    render(<Mail first="sail" back={back} onOpenChange={onOpenChange} />);
    const link = screen.getByRole("link", { name: "All letters" });
    expect(link).toHaveAttribute("href", "#letters");
    expect(link).not.toHaveAttribute("type");
    await userEvent.click(link);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("gives the Back in a list inside another to the outer one", async () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <ListDetail open onOpenChange={outer}>
        <ListDetailList label="Folders">Folders</ListDetailList>
        <ListDetailContent label="Folder">
          <ListDetail onOpenChange={inner}>
            <ListDetailList label="Letters">
              <ListDetailBack label="All folders" />
            </ListDetailList>
            <ListDetailContent label="Letter">None</ListDetailContent>
          </ListDetail>
        </ListDetailContent>
      </ListDetail>,
    );
    await userEvent.click(screen.getByRole("button", { name: "All folders" }));
    expect(outer).toHaveBeenCalledOnce();
    expect(inner).not.toHaveBeenCalled();
  });

  it("keeps by itself whether an entry is open, for entries that say so", async () => {
    render(
      <ListDetail>
        <ListDetailList label="Letters">
          <Opener />
        </ListDetailList>
        <ListDetailContent label="Letter">
          <ListDetailBack />
        </ListDetailContent>
      </ListDetail>,
    );
    await userEvent.click(entry("narrow, closed"));
    expect(region("Letter")).toHaveFocus();
    await userEvent.click(entry("Back"));
    expect(entry("narrow, closed")).toHaveFocus();
  });
});

function Opener() {
  const { open, narrow, setOpen } = useListDetail();
  return (
    <button type="button" onClick={() => setOpen(true)}>
      {`${narrow ? "narrow" : "wide"}, ${open ? "open" : "closed"}`}
    </button>
  );
}

describe("ListDetail", () => {
  it("comes from the server with the right one shown, and is taken over without a word", async () => {
    const page = (
      <StrictMode>
        <Mail first="sail" resizable />
      </StrictMode>
    );
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(page);
    expect(container.querySelector("[data-slot=list-detail-list-pane]")).toHaveAttribute(
      "data-away",
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(container, page));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    act(() => root.unmount());
    container.remove();
  });

  it("has nothing that axe finds", async () => {
    const { container } = render(<Mail first="sail" aside="Since May" />);
    await expectNoA11yViolations(container);
  });
});
