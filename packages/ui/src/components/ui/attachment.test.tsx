import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Attachment,
  AttachmentInfo,
  AttachmentList,
  type AttachmentListProps,
  AttachmentMedia,
  type AttachmentProps,
  AttachmentRemove,
} from "./attachment.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const item = () => slot("attachment") as HTMLElement;
const note = () => slot("attachment-note");
const picture = () => slot("attachment-picture");
const icon = () => slot("file-type-icon");
const ring = () => screen.getByRole("progressbar");
const remover = (name: string) => screen.getByRole("button", { name: `Remove ${name}` });
/** Its own live region: the ring in it has one too. */
const said = () =>
  document.querySelector("[data-slot=attachment]>[data-slot=announcer]") as HTMLElement;
const lease = { name: "Lease.pdf", bytes: 248_000, locale: "en-US" } as const;
const photo = () => new File(["x".repeat(2_000)], "Terrace.jpg", { type: "image/jpeg" });

let made = 0;
beforeEach(() => {
  made = 0;
  URL.createObjectURL = vi.fn(() => `blob:made-${++made}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.useRealTimers());

interface FilesProps extends AttachmentListProps {
  names?: string[];
  /** Whether the list goes together with its last file. */
  goes?: boolean;
}
/** A list above a text field, as in a prompt. */
function Files({ names: start = ["a.pdf", "b.pdf", "c.pdf"], goes = false, ...props }: FilesProps) {
  const [names, setNames] = useState(start);
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      {(names.length > 0 || !goes) && (
        <AttachmentList onEmptyFocus={() => field.current?.focus()} {...props}>
          {names.map((name) => (
            <Attachment
              key={name}
              name={name}
              onRemove={() => setNames((all) => all.filter((each) => each !== name))}
            />
          ))}
        </AttachmentList>
      )}
      <textarea ref={field} aria-label="Message" />
      <button type="button" onClick={() => setNames((all) => [...all, `${all.length}.txt`])}>
        Add
      </button>
    </>
  );
}

/** A page that moves the focus itself when a file is removed. */
function Page() {
  const [names, setNames] = useState(["a.pdf", "b.pdf"]);
  const other = useRef<HTMLInputElement>(null);
  return (
    <>
      <AttachmentList>
        {names.map((name) => (
          <Attachment
            key={name}
            name={name}
            onRemove={() => {
              setNames((all) => all.filter((each) => each !== name));
              other.current?.focus();
            }}
          />
        ))}
      </AttachmentList>
      <input ref={other} aria-label="Other" />
    </>
  );
}

/** A file that has failed until it is tried again. */
function Tried() {
  const [status, setStatus] = useState<AttachmentProps["status"]>("error");
  return (
    <Attachment
      {...lease}
      status={status}
      onRetry={() => setStatus("uploading")}
      onRemove={() => {}}
    />
  );
}

describe("AttachmentList", () => {
  it("is a list of items with a name, and nothing without a file", () => {
    const { rerender } = render(
      <AttachmentList>
        <Attachment name="a.pdf" />
        <Attachment name="b.pdf" variant="row" />
      </AttachmentList>,
    );
    const list = screen.getByRole("list", { name: "Attachments" });
    expect(list.tagName).toBe("UL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    rerender(<AttachmentList label="Files for you">{[]}</AttachmentList>);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("draws a file that stands alone as no item of a list", () => {
    render(<Attachment name="a.pdf" />);
    expect(item().tagName).toBe("DIV");
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("shows a file that was added to a row at its end", async () => {
    const user = userEvent.setup();
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    render(<Files layout="scroll" />);
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("UL");
    Object.defineProperty(list, "scrollWidth", { value: 900 });
    await user.click(remover("b.pdf"));
    expect(scrollTo).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 900 });
  });

  it("takes a ref, a class and other attributes in both layouts", () => {
    for (const layout of ["wrap", "scroll"] as const) {
      const ref = createRef<HTMLElement>();
      const { unmount } = render(
        <AttachmentList ref={ref} layout={layout} className="mt-9" data-testid="files">
          <Attachment name="a.pdf" />
        </AttachmentList>,
      );
      expect(ref.current).toBe(screen.getByTestId("files"));
      expect(ref.current).toHaveClass("mt-9", "flex");
      expect(ref.current).toHaveAttribute("data-slot", "attachment-list");
      unmount();
    }
  });
});

describe("Attachment", () => {
  it("says the name, the kind and the size in words, whatever its form", async () => {
    for (const variant of ["tile", "row", "chip"] as const) {
      const { container, unmount } = render(
        <AttachmentList>
          <Attachment {...lease} variant={variant} />
        </AttachmentList>,
      );
      expect(slot("attachment-info")).toHaveTextContent(/^Lease\.pdf, PDF, 248 kilobytes/);
      if (variant !== "tile") {
        expect(note()).toHaveTextContent(/^248 kB$/);
        expect(note()).toHaveAttribute("aria-hidden", "true");
      }
      await expectNoA11yViolations(container);
      unmount();
    }
  });

  it("tells an empty file from one whose size nobody knows", () => {
    const { rerender } = render(<Attachment {...lease} variant="row" bytes={0} />);
    expect(note()).toHaveTextContent(/^0 bytes$/);
    expect(item()).toHaveTextContent("Lease.pdf, PDF, 0 bytes");
    for (const bytes of [undefined, -1, Number.NaN]) {
      rerender(<Attachment {...lease} variant="row" bytes={bytes} />);
      // The kind stands there, so that the row keeps its height.
      expect(note()).toHaveTextContent(/^PDF$/);
    }
  });

  it("reads the name, the kind and the size from a File", () => {
    const file = new File(["12345"], "Minutes.docx");
    const { rerender } = render(<Attachment file={file} variant="row" locale="en-US" />);
    expect(item()).toHaveTextContent("Minutes.docx, Document, 5 bytes");
    // What the page says itself counts more.
    rerender(<Attachment file={file} name="Notes.txt" bytes={7} variant="row" locale="en-US" />);
    expect(item()).toHaveTextContent("Notes.txt, Text, 7 bytes");
    // A Blob has no name: the kind stands there, and once.
    rerender(<Attachment file={new Blob(["1"], { type: "audio/mpeg" })} variant="row" />);
    expect(slot("attachment-name")).toHaveTextContent(/^Audio, 1 byte$/);
  });

  it("cuts a long name in its middle, and keeps its ending", () => {
    const name = "Minutes of the general meeting of the housing association in spring.final.pdf";
    render(<Attachment name={name} />);
    expect(slot("truncate-halves")?.getAttribute("data-tail")).toMatch(/\.pdf$/);
    expect(slot("truncate-text")).toHaveTextContent(name);
    expect(item()).toHaveAttribute("title", name);
  });

  it("shows a picture that was chosen, and gives its address back", () => {
    vi.useFakeTimers();
    const [first, second] = [photo(), photo()];
    const { rerender, unmount } = render(<Attachment file={first} />);
    expect(screen.getByRole("img", { name: "Terrace.jpg" })).toHaveAttribute("src", "blob:made-1");
    expect(item()).toHaveTextContent(", Picture, 2 kilobytes");
    rerender(<Attachment file={first} status="uploading" progress={10} />);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    rerender(<Attachment file={second} />);
    expect(picture()).toHaveAttribute("src", "blob:made-2");
    act(() => vi.runAllTimers());
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:made-1");
    unmount();
    act(() => vi.runAllTimers());
    expect(URL.revokeObjectURL).toHaveBeenLastCalledWith("blob:made-2");
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it("makes no address for a file that is no picture, nor beside a src", () => {
    const { rerender } = render(<Attachment file={new File(["1"], "a.pdf")} />);
    expect(icon()).toBeInTheDocument();
    rerender(<Attachment file={photo()} src="/small/terrace.jpg" />);
    expect(picture()).toHaveAttribute("src", "/small/terrace.jpg");
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("has the icon of its kind where the browser can't draw the picture", () => {
    render(<Attachment name="Garden.heic" src="/garden.heic" />);
    expect(icon()).toBeNull();
    fireEvent.error(picture() as Element);
    expect(picture()).toBeNull();
    expect(icon()).toHaveAttribute("data-kind", "image");
    expect(item()).toHaveTextContent(/^Garden\.heic, Picture$/);
  });

  it("names the smallest tile by its icon, which has no room for letters", async () => {
    const { container } = render(<Attachment {...lease} size="sm" href="/lease.pdf" />);
    expect(screen.getByRole("img", { name: "Lease.pdf" })).toBe(icon());
    expect(slot("truncate")).toBeNull();
    expect(screen.getByRole("link", { name: "Lease.pdf" })).toHaveAttribute("href", "/lease.pdf");
    await expectNoA11yViolations(container);
  });

  it("opens by a link round its name or its picture", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Attachment {...lease} href="/files/lease.pdf" />);
    expect(screen.getByRole("link", { name: "Lease.pdf" })).toHaveAttribute(
      "href",
      "/files/lease.pdf",
    );
    rerender(<Attachment name="Terrace.jpg" src="/small.jpg" href="/files/terrace.jpg" />);
    expect(screen.getByRole("link", { name: "Terrace.jpg" })).toContainElement(picture());
    rerender(<Attachment {...lease} nameRender={<button type="button" onClick={onClick} />} />);
    await user.click(screen.getByRole("button", { name: "Lease.pdf" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("opens nothing at an address that could run something", () => {
    for (const href of [
      "javascript:alert(1)",
      "java\nscript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "blob:https://app.example/1",
      "https://bank.example@evil.example",
    ]) {
      const { unmount } = render(
        <Attachment {...lease} href={href} nameRender={<a href={href}>x</a>} />,
      );
      expect(screen.queryByRole("link"), href).toBeNull();
      expect(document.querySelector("a"), href).toBeNull();
      unmount();
    }
  });

  it("shows how far it is, and never runs backwards", () => {
    const { rerender } = render(
      <Attachment {...lease} variant="row" status="uploading" progress={40} />,
    );
    expect(ring()).toHaveAccessibleName("Uploading Lease.pdf");
    expect(ring()).toHaveAttribute("aria-valuenow", "40");
    expect(ring()).toHaveAttribute("aria-valuetext", "40%");
    expect(note()).toHaveTextContent("Uploading, 40%");
    const show = (props: AttachmentProps) =>
      rerender(<Attachment {...lease} variant="row" {...props} />);
    show({ status: "uploading", progress: 20 });
    expect(ring()).toHaveAttribute("aria-valuenow", "40");
    // Not done before it is.
    show({ status: "uploading", progress: 99.6 });
    expect(note()).toHaveTextContent("Uploading, 99%");
    show({ status: "uploading", progress: 400 });
    expect(ring()).toHaveAttribute("aria-valuenow", "100");
    // Another file in its place, or another try, begins at its own beginning.
    show({ status: "uploading", progress: 5, name: "Other.pdf" });
    expect(ring()).toHaveAttribute("aria-valuenow", "5");
    show({ status: "error" });
    show({ status: "uploading", progress: 0 });
    expect(ring()).toHaveAttribute("aria-valuenow", "0");
    expect(note()).toHaveTextContent("Uploading, 0%");
  });

  it("has no value while nobody knows how far it is, or it is being read", () => {
    const { rerender } = render(<Attachment {...lease} variant="row" status="uploading" />);
    for (const progress of [undefined, null, Number.NaN]) {
      rerender(<Attachment {...lease} variant="row" status="uploading" progress={progress} />);
      expect(ring()).not.toHaveAttribute("aria-valuenow");
      expect(ring()).toHaveAttribute("aria-valuetext", "Uploading");
      expect(note()).toHaveTextContent(/^Uploading$/);
    }
    rerender(<Attachment {...lease} variant="row" status="processing" progress={50} />);
    expect(ring()).not.toHaveAttribute("aria-valuenow");
    expect(ring()).toHaveAccessibleName("Reading Lease.pdf");
    expect(note()).toHaveTextContent(/^Reading$/);
  });

  it("keeps a file that failed, says why, and tries again", async () => {
    const user = userEvent.setup();
    let settle = () => {};
    const onRetry = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
    );
    for (const variant of ["tile", "row", "chip"] as const) {
      const { container, unmount } = render(
        <Attachment {...lease} {...{ variant, onRetry }} status="error" error="Too large" />,
      );
      expect(screen.getByText("Too large")).toBeVisible();
      expect(slot("attachment-alert")).toBeInTheDocument();
      const again = screen.getByRole("button", { name: "Try Lease.pdf again" });
      await user.click(again);
      expect(again).toHaveAttribute("aria-busy", "true");
      await act(async () => settle());
      expect(again).not.toHaveAttribute("aria-busy", "true");
      await expectNoA11yViolations(container);
      unmount();
    }
    expect(onRetry).toHaveBeenCalledTimes(3);
    render(<Attachment {...lease} status="error" />);
    expect(note()).toHaveTextContent("Upload failed");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says once that it is there, or why it failed", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Attachment {...lease} status="uploading" />);
    const wait = () => act(() => vi.advanceTimersByTime(600));
    wait();
    expect(said()).toBeEmptyDOMElement();
    rerender(<Attachment {...lease} status="processing" />);
    wait();
    expect(said()).toBeEmptyDOMElement();
    rerender(<Attachment {...lease} status="ready" />);
    wait();
    expect(said()).toHaveTextContent("Lease.pdf is ready");
    act(() => vi.advanceTimersByTime(10_000));
    expect(said()).toBeEmptyDOMElement();
    rerender(<Attachment {...lease} status="ready" bytes={1} />);
    wait();
    expect(said()).toBeEmptyDOMElement();
    rerender(<Attachment {...lease} status="error" error="The connection was lost" />);
    wait();
    expect(said()).toHaveTextContent("Lease.pdf: The connection was lost");
    // Tried again at once, the failure isn't said any more.
    rerender(<Attachment {...lease} status="uploading" />);
    expect(said()).toBeEmptyDOMElement();
  });

  it("has nothing to say about a file that was there from the start", () => {
    render(<Attachment {...lease} />);
    expect(said()).toBeNull();
  });

  it("writes in the words and the numbers of another language", () => {
    render(
      <Attachment
        name="Vertrag.pdf"
        bytes={1_250_000}
        variant="row"
        locale="de"
        status="uploading"
        progress={42}
        onRemove={() => {}}
        labels={{
          kind: () => "PDF",
          uploading: (percent) => `Wird geladen: ${percent}`,
          progress: (name) => `${name} wird geladen`,
          remove: (name) => `${name} entfernen`,
        }}
      />,
    );
    expect(item()).toHaveTextContent("Vertrag.pdf, PDF, 1,3 Megabyte");
    expect(note()).toHaveTextContent(/^Wird geladen: 42\s%$/);
    expect(ring()).toHaveAccessibleName("Vertrag.pdf wird geladen");
    expect(screen.getByRole("button", { name: "Vertrag.pdf entfernen" })).toBeInTheDocument();
  });

  it("draws your own parts, words and picture", () => {
    const parts = {
      media: createRef<HTMLElement>(),
      info: createRef<HTMLElement>(),
      remove: createRef<HTMLElement>(),
    };
    const onRemove = vi.fn();
    render(
      <Attachment {...lease} variant="row" className="w-full" data-testid="file">
        <AttachmentMedia ref={parts.media} className="bg-info">
          <img src="/cover.png" alt="" />
        </AttachmentMedia>
        <AttachmentInfo ref={parts.info} className="gap-4">
          12 pages
        </AttachmentInfo>
        <AttachmentRemove ref={parts.remove} onRemove={onRemove} label="Take it away" />
      </Attachment>,
    );
    expect(screen.getByTestId("file")).toHaveClass("w-full");
    expect(parts.media.current).toHaveClass("bg-info");
    expect(parts.media.current?.querySelector("img")).toHaveAttribute("src", "/cover.png");
    expect(icon()).toBeNull();
    expect(parts.info.current).toHaveClass("gap-4");
    expect(note()).toHaveTextContent(/^12 pages$/);
    expect(note()).not.toHaveAttribute("aria-hidden");
    fireEvent.click(screen.getByRole("button", { name: "Take it away" }));
    expect(onRemove).toHaveBeenCalledOnce();
    expect(parts.remove.current).toHaveAccessibleName("Take it away");
  });

  it("shows how far it is in place of words of your own", () => {
    render(
      <Attachment {...lease} variant="row" status="uploading">
        <AttachmentInfo>12 pages</AttachmentInfo>
      </Attachment>,
    );
    expect(note()).toHaveTextContent(/^Uploading$/);
  });

  it("says which part stands outside an Attachment", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AttachmentInfo />)).toThrow(
      "Glowyx UI: AttachmentInfo must be used inside an Attachment.",
    );
    quiet.mockRestore();
  });

  it("is drawn on a server, and taken over without a word", async () => {
    const files = (
      <AttachmentList>
        <Attachment {...lease} />
        <Attachment {...lease} variant="row" status="uploading" progress={40} />
        <Attachment name="Terrace.jpg" src="/small.jpg" onRemove={() => {}} />
      </AttachmentList>
    );
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(files);
    expect(box).toHaveTextContent("Lease.pdf, PDF, 248 kilobytes");
    const complaints = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(box, files));
    expect(complaints).not.toHaveBeenCalled();
    complaints.mockRestore();
    act(() => root.unmount());
    box.remove();
  });
});

describe("AttachmentRemove", () => {
  it("hands the focus to the next file, else to the one before", async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Files />
      </StrictMode>,
    );
    act(() => remover("b.pdf").focus());
    await user.keyboard("{Enter}");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(remover("c.pdf")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(remover("a.pdf")).toHaveFocus();
  });

  it("gives the focus to the text field after the last one, whether the list stays or goes", async () => {
    const user = userEvent.setup();
    for (const goes of [true, false]) {
      const { unmount } = render(<Files names={["a.pdf"]} goes={goes} />);
      act(() => remover("a.pdf").focus());
      await user.keyboard(" ");
      expect(screen.queryByRole("list")).toBeNull();
      expect(screen.getByRole("textbox")).toHaveFocus();
      unmount();
    }
  });

  it("leaves the focus where it was under a mouse", async () => {
    const user = userEvent.setup();
    render(<Files />);
    await user.click(screen.getByRole("textbox"));
    await user.click(remover("b.pdf"));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("leaves the focus alone when the page has moved it", async () => {
    const user = userEvent.setup();
    render(<Page />);
    act(() => remover("a.pdf").focus());
    await user.keyboard("{Enter}");
    expect(screen.getByRole("textbox", { name: "Other" })).toHaveFocus();
  });

  it("works for as long as the removal does", async () => {
    const user = userEvent.setup();
    let settle = () => {};
    const onRemove = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
        }),
    );
    render(<Attachment {...lease} variant="row" onRemove={onRemove} />);
    await user.click(remover("Lease.pdf"));
    expect(remover("Lease.pdf")).toHaveAttribute("aria-busy", "true");
    await user.click(remover("Lease.pdf"));
    expect(onRemove).toHaveBeenCalledOnce();
    await act(async () => settle());
    expect(remover("Lease.pdf")).not.toHaveAttribute("aria-busy", "true");
  });

  it("isn't there in a message that was sent", () => {
    render(<Attachment {...lease} variant="chip" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the focus on a file that is tried again, and off Remove", async () => {
    const user = userEvent.setup();
    render(<Tried />);
    act(() => screen.getByRole("button", { name: "Try Lease.pdf again" }).focus());
    await user.keyboard("{Enter}");
    expect(ring()).toBeInTheDocument();
    expect(item()).toHaveFocus();
  });
});
