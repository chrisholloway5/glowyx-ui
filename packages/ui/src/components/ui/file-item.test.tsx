import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FileItem, type FileItemProps, FileThumb } from "./file-item.js";

const item = () => document.querySelector("[data-slot=file-item]") as HTMLElement;
const meta = () => document.querySelector("[data-slot=file-item-meta]") as HTMLElement;
const picture = () => document.querySelector("[data-slot=file-thumb-picture]");
const icon = () => document.querySelector("[data-slot=file-type-icon]");
const lease = { name: "Lease 2026.pdf", bytes: 248_000, locale: "en-US" } as const;

function Retried() {
  const [state, setState] = useState<FileItemProps["state"]>("error");
  return (
    <FileItem {...lease} state={state} onRetry={() => setState("uploading")} onRemove={() => {}} />
  );
}

function Files() {
  const [names, setNames] = useState(["a.pdf", "b.pdf", "c.pdf"]);
  return (
    <ul>
      {names.map((name) => (
        <FileItem
          key={name}
          name={name}
          render={<li />}
          onRemove={() => setNames((all) => all.filter((each) => each !== name))}
        />
      ))}
    </ul>
  );
}

describe("FileItem", () => {
  afterEach(() => vi.useRealTimers());

  it("says the name, the kind and the size in words", async () => {
    const { container } = render(<FileItem {...lease} detail="Changed yesterday" />);
    expect(item()).toHaveTextContent("Lease 2026.pdf, PDF, 248 kilobytes");
    expect(meta()).toHaveTextContent(/^248 kB\s·\sChanged yesterday$/);
    await expectNoA11yViolations(container);
  });

  it("tells an empty file from one whose size nobody knows", () => {
    const { rerender } = render(<FileItem {...lease} bytes={0} />);
    expect(meta()).toHaveTextContent(/^0 bytes$/);
    rerender(<FileItem {...lease} bytes={undefined} />);
    // The kind stands there, so that the row keeps its height.
    expect(meta()).toHaveTextContent(/^PDF$/);
    expect(item()).toHaveTextContent(/Lease 2026\.pdf, PDFPDF$/);
  });

  it("shows the icon in place of a picture that is broken", () => {
    render(<FileItem name="Kitchen.jpg" src="/kitchen.jpg" />);
    expect(icon()).toBeNull();
    fireEvent.error(picture() as Element);
    expect(picture()).toBeNull();
    expect(icon()).toHaveAttribute("data-kind", "image");
  });

  it("keeps the ending of a long name and has all of it in the page", () => {
    const name = "Contract with the owner of the house, final-3.pdf";
    render(<FileItem name={name} />);
    expect(screen.getByText(name)).toBeInTheDocument();
    expect(document.querySelector("[data-slot=truncate-halves]")).toHaveAttribute(
      "data-tail",
      expect.stringMatching(/\.pdf$/),
    );
  });

  it("opens by its name, as a link or as a button of your own", async () => {
    const open = vi.fn();
    const { rerender } = render(<FileItem {...lease} href="/lease.pdf" />);
    expect(screen.getByRole("link", { name: "Lease 2026.pdf" })).toHaveAttribute(
      "href",
      "/lease.pdf",
    );
    rerender(<FileItem {...lease} nameRender={<button type="button" onClick={open} />} />);
    await userEvent.click(screen.getByRole("button", { name: "Lease 2026.pdf" }));
    expect(open).toHaveBeenCalledOnce();
    for (const off of [{ state: "missing" }, { disabled: true }] as const) {
      rerender(<FileItem {...lease} href="/lease.pdf" {...off} />);
      expect(screen.queryByRole("link")).toBeNull();
    }
  });

  it("shows how far an upload is in a real progress bar", () => {
    const { rerender } = render(<FileItem {...lease} state="uploading" progress={42} />);
    const bar = screen.getByRole("progressbar", { name: "Uploading Lease 2026.pdf" });
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(meta()).toHaveTextContent("Uploading, 42%");
    rerender(<FileItem {...lease} state="uploading" />);
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
    rerender(<FileItem {...lease} state="uploading" progress={140} />);
    expect(meta()).toHaveTextContent("Uploading, 100%");
    // 0 of 0 bytes.
    rerender(<FileItem {...lease} state="uploading" progress={Number.NaN} />);
    expect(meta()).toHaveTextContent(/^Uploading$/);
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
  });

  it("says the end of an upload and its error once, and nothing when the page opens", () => {
    vi.useFakeTimers();
    const wait = () => act(() => void vi.advanceTimersByTime(600));
    const { rerender, unmount } = render(<FileItem {...lease} state="uploading" progress={90} />);
    rerender(<FileItem {...lease} state="done" />);
    wait();
    expect(screen.getByRole("status")).toHaveTextContent("Lease 2026.pdf: Uploaded");
    rerender(<FileItem {...lease} state="error" error="Larger than 20 MB" />);
    wait();
    expect(screen.getByRole("status")).toHaveTextContent("Lease 2026.pdf: Larger than 20 MB");
    unmount();
    render(<FileItem {...lease} state="error" />);
    wait();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(meta()).toHaveTextContent("Upload failed");
  });

  it("names its buttons after the file, and has Try again only for an error", async () => {
    const [retry, remove] = [vi.fn(), vi.fn()];
    const buttons = { onRetry: retry, onRemove: remove };
    const { rerender } = render(<FileItem {...lease} {...buttons} state="error" />);
    await userEvent.click(screen.getByRole("button", { name: "Try Lease 2026.pdf again" }));
    await userEvent.click(screen.getByRole("button", { name: "Remove Lease 2026.pdf" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
    rerender(<FileItem {...lease} {...buttons} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    rerender(<FileItem {...lease} {...buttons} disabled />);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("keeps the focus on the file after Try again, not on Remove", async () => {
    render(<Retried />);
    screen.getByRole("button", { name: /^Try/ }).focus();
    await userEvent.keyboard("{Enter}");
    expect(item()).toHaveFocus();
  });

  it("gives the focus to the next file when one is removed, and to the one before the last", async () => {
    render(<Files />);
    const button = (name: string) => screen.getByRole("button", { name: `Remove ${name}` });
    button("b.pdf").focus();
    await userEvent.keyboard("{Enter}");
    expect(button("c.pdf")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(button("a.pdf")).toHaveFocus();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("reads the error of a chip, which has no room to write it", () => {
    render(<FileItem {...lease} layout="chip" state="error" error="Larger than 20 MB" />);
    expect(meta()).toHaveTextContent("Larger than 20 MB");
    expect(meta().firstElementChild).toHaveAttribute("title", "Larger than 20 MB");
  });

  it("says what is chosen and speaks another language", () => {
    render(
      <FileItem
        {...lease}
        selected
        onRemove={() => {}}
        labels={{ selected: "Ausgewählt", remove: (name) => `${name} entfernen` }}
      />,
    );
    expect(item()).toHaveAttribute("data-selected");
    expect(item()).toHaveTextContent("Ausgewählt");
    expect(screen.getByRole("button", { name: "Lease 2026.pdf entfernen" })).toBeInTheDocument();
  });

  it("forwards its ref, merges className last, takes other actions and renders on a server", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <FileItem
        {...lease}
        ref={ref}
        className="rounded-none"
        actions={<button type="button">Share</button>}
      />,
    );
    expect(ref.current).toBe(item());
    expect(item()).toHaveClass("rounded-none");
    expect(item()).not.toHaveClass("rounded-lg");
    expect(within(item()).getByRole("button", { name: "Share" })).toBeInTheDocument();
    expect(renderToString(<FileItem {...lease} state="uploading" />)).toContain("Lease 2026.pdf");
  });
});

describe("FileThumb", () => {
  it("is hidden beside a name, and named when it stands alone", () => {
    const { rerender } = render(<FileThumb name="Plan.pdf" />);
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<FileThumb name="Plan.pdf" label="PDF" />);
    expect(screen.getByRole("img", { name: "PDF" })).toBeInTheDocument();
    rerender(<FileThumb name="Plan.png" src="/plan.png" label="Ground floor" />);
    expect(screen.getByRole("img", { name: "Ground floor" })).toHaveAttribute("src", "/plan.png");
  });
});
