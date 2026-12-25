import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import {
  FileUpload,
  FileUploadClear,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemActions,
  FileUploadItemPreview,
  FileUploadItemProgress,
  FileUploadList,
  type FileUploadProps,
  type FileUploadTask,
  FileUploadTrigger,
  type UploadFile,
} from "./file-upload.js";
import { Form } from "./form.js";

const file = (name: string, type = "application/pdf", size = 4) =>
  new File(["x".repeat(size)], name, { type, lastModified: 1 });
const lease = file("Lease.pdf");
const plan = file("Plan.pdf");
const sea = file("Sea.png", "image/png");

const picker = () => document.querySelector("[data-slot=file-upload-picker]") as HTMLInputElement;
const zone = () => document.querySelector("[data-slot=file-upload-dropzone]") as HTMLElement;
/** As the browser does after its dialog. */
const choose = (...files: File[]) =>
  fireEvent.change(picker(), { target: { files } as unknown as EventTarget });
const names = () =>
  [...document.querySelectorAll("[data-slot=file-item-name]")].map(
    (name) => name.textContent?.split(", ")[0],
  );
const refused = () =>
  [...document.querySelectorAll("[data-slot=file-upload-refused] > li")].map((line) =>
    line.textContent?.replace("Error: ", ""),
  );
const trigger = () => screen.getByRole("button", { name: /^(Choose|Replace)/ });

function drop(element: Element, files: File[], folder?: string) {
  const event = createEvent.drop(element, {
    dataTransfer: {
      types: ["Files"],
      files,
      items: files.map((each) => ({
        kind: "file",
        type: each.type,
        getAsFile: () => each,
        webkitGetAsEntry: () => ({ isDirectory: each.name === folder, name: each.name }),
      })),
    },
  });
  fireEvent(element, event);
  return event.defaultPrevented;
}

/** An upload that the test ends by hand. */
function server() {
  const tasks = new Map<
    string,
    FileUploadTask & {
      done: (value?: unknown) => Promise<void>;
      fail: (why?: unknown) => Promise<void>;
    }
  >();
  const upload = vi.fn(
    (task: FileUploadTask) =>
      new Promise<unknown>((resolve, reject) => {
        const settle = (end: (value: unknown) => void) => (value?: unknown) =>
          act(async () => end(value));
        tasks.set(task.file.name, { ...task, done: settle(resolve), fail: settle(reject) });
      }),
  );
  const task = (name: string) => {
    const found = tasks.get(name);
    if (!found) throw new Error(`${name} isn't uploaded`);
    return found;
  };
  return { upload, task };
}

const states = () =>
  [...document.querySelectorAll("[data-slot=file-item]")].map((item) =>
    item.getAttribute("data-state"),
  );

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:made");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.useRealTimers());

/** Takes two files at most, and refuses by keeping what it has. */
function Owner() {
  const [files, setFiles] = useState<UploadFile[]>([]);
  return (
    <FileUpload
      multiple
      value={files}
      onValueChange={(next) => next.length < 3 && setFiles(next)}
    />
  );
}

describe("FileUpload", () => {
  it("adds to the list, and takes the same file again after it was removed", async () => {
    const onValueChange = vi.fn();
    render(<FileUpload multiple onValueChange={onValueChange} />);
    choose(lease);
    choose(plan, sea);
    expect(names()).toEqual(["Lease.pdf", "Plan.pdf", "Sea.png"]);
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ reason: "add" });
    await userEvent.click(screen.getByRole("button", { name: "Remove Lease.pdf" }));
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ reason: "remove" });
    // The input is empty, or the browser would report no change.
    expect(picker().value).toBe("");
    choose(lease);
    expect(names()).toEqual(["Plan.pdf", "Sea.png", "Lease.pdf"]);
  });

  it("opens the browser's dialog from the button and from the area, once", async () => {
    const onClick = vi.fn();
    render(<FileUpload accept=".pdf" capture="environment" directory />);
    picker().addEventListener("click", onClick);
    expect(picker()).toHaveAttribute("accept", ".pdf");
    expect(picker()).toHaveAttribute("capture", "environment");
    expect(picker()).toHaveAttribute("webkitdirectory");
    await userEvent.click(trigger());
    expect(onClick).toHaveBeenCalledTimes(1);
    await userEvent.click(zone());
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("holds one file unless told otherwise, and the next one replaces it", () => {
    render(<FileUpload defaultValue={[{ id: "a", name: "Old.pdf" }]} />);
    expect(trigger()).toHaveTextContent("Replace");
    choose(plan);
    expect(names()).toEqual(["Plan.pdf"]);
    drop(zone(), [lease, sea]);
    expect(names()).toEqual(["Lease.pdf"]);
    expect(refused()).toEqual(["Sea.png was not added. The limit is 1 file."]);
  });

  it("names each refused file with its reason, dropped ones too", () => {
    const onFilesRefused = vi.fn();
    render(
      <FileUpload
        accept=".pdf,image/*"
        maxSize={2000}
        maxFiles={3}
        locale="en-US"
        onFilesRefused={onFilesRefused}
      />,
    );
    expect(screen.getByText("PDF or images, up to 2 kB each, 3 files at most")).toBeVisible();
    expect(trigger()).toHaveAccessibleDescription(
      "PDF or images, up to 2 kB each, 3 files at most",
    );
    drop(zone(), [lease, file("Film.mov", "video/quicktime"), file("Big.pdf", undefined, 3000)]);
    expect(names()).toEqual(["Lease.pdf"]);
    expect(refused()).toEqual([
      "Big.pdf is too large. The limit is 2 kB.",
      "Film.mov is not a type of file that can be added here.",
    ]);
    expect(
      onFilesRefused.mock.lastCall?.[0].map((one: { problem: string }) => one.problem),
    ).toEqual(["too-large", "type"]);
    choose(lease, file("Empty.pdf", undefined, 0));
    expect(refused()).toEqual(["Lease.pdf is in the list already.", "Empty.pdf is empty."]);
    // The next good one takes the messages away.
    choose(plan);
    expect(refused()).toEqual([]);
  });

  it("names the least size, and calls no file empty that isn't", () => {
    const { rerender } = render(<FileUpload minSize={1000} maxSize={2000} locale="en-US" />);
    expect(screen.getByText("From 1 kB to 2 kB")).toBeVisible();
    choose(file("Scan.pdf", undefined, 500));
    expect(refused()).toEqual(["Scan.pdf is too small. It needs 1 kB or more."]);
    rerender(<FileUpload minSize={1000} multiple locale="en-US" />);
    expect(screen.getByText("At least 1 kB each")).toBeVisible();
  });

  it("says a folder is one, and sums up very many", () => {
    render(<FileUpload maxFiles={2} />);
    drop(zone(), [new File([], "Holiday")], "Holiday");
    expect(refused()).toEqual(["Holiday is a folder. Choose the files in it."]);
    choose(...Array.from({ length: 20 }, (_, i) => file(`${i}.pdf`)));
    expect(names()).toHaveLength(2);
    expect(refused()).toHaveLength(4);
    expect(refused().at(-1)).toBe("15 more files were not added.");
  });

  it("catches a drop beside it, so that the browser opens nothing", () => {
    render(
      <>
        <FileUpload />
        <p>Beside</p>
      </>,
    );
    expect(drop(screen.getByText("Beside"), [lease])).toBe(true);
    expect(names()).toEqual([]);
  });

  it("with page, shows itself only while files are held and takes them anywhere", () => {
    render(
      <>
        <FileUpload multiple>
          <FileUploadDropzone variant="page" />
          <FileUploadTrigger />
          <FileUploadList />
        </FileUpload>
        <p>Beside</p>
      </>,
    );
    expect(zone()).toBeNull();
    const held = { dataTransfer: { types: ["Files"], items: [], files: [] } };
    fireEvent.dragOver(screen.getByText("Beside"), held);
    expect(zone()).toHaveTextContent("Let go to add them");
    drop(screen.getByText("Beside"), [lease]);
    expect(zone()).toBeNull();
    expect(names()).toEqual(["Lease.pdf"]);
  });

  it("speaks what was added and refused, once", () => {
    vi.useFakeTimers();
    render(<FileUpload multiple accept=".pdf" />);
    choose(lease, plan, sea);
    act(() => void vi.advanceTimersByTime(600));
    const spoken = document.querySelector("[data-slot=file-upload] > [data-slot=announcer]");
    expect(spoken).toHaveTextContent(
      "2 files added. Sea.png is not a type of file that can be added here.",
    );
  });

  it("hands the focus on after a file was removed, and at last to the button", async () => {
    render(
      <FileUpload multiple defaultValue={["a", "b", "c"].map((id) => ({ id, name: `${id}.pdf` }))}>
        <FileUploadTrigger />
        <FileUploadList />
        <FileUploadClear />
      </FileUpload>,
    );
    const cross = (name: string) => screen.getByRole("button", { name: `Remove ${name}.pdf` });
    cross("b").focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(cross("c")).toHaveFocus());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(cross("a")).toHaveFocus());
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(screen.queryByRole("button", { name: "Remove all" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("does nothing while disabled, by itself, its Field or a fieldset", () => {
    for (const ui of [
      <FileUpload key="1" disabled />,
      <Field key="2" disabled>
        <FileUpload />
      </Field>,
      <fieldset key="3" disabled>
        <FileUpload />
      </fieldset>,
    ]) {
      const { unmount } = render(ui);
      expect(trigger()).toBeDisabled();
      drop(zone(), [lease]);
      expect(names()).toEqual([]);
      unmount();
    }
  });

  it("can be controlled, also by an owner who refuses", () => {
    render(<Owner />);
    choose(lease, plan, sea);
    expect(names()).toEqual([]);
    choose(lease);
    choose(plan);
    choose(sea);
    expect(names()).toEqual(["Lease.pdf", "Plan.pdf"]);
  });
});

describe("FileUpload with upload", () => {
  const setup = (props?: Partial<FileUploadProps>) => {
    const { upload, task } = server();
    const onValueChange = vi.fn();
    const view = render(
      <StrictMode>
        <FileUpload
          multiple
          upload={upload}
          locale="en-US"
          onValueChange={onValueChange}
          {...props}
        />
      </StrictMode>,
    );
    return { upload, task, onValueChange, ...view };
  };

  it("uploads some at a time, each with its own progress", async () => {
    const { upload, task, onValueChange } = setup({ concurrency: 2 });
    choose(lease, plan, sea);
    expect(states()).toEqual(["uploading", "uploading", "ready"]);
    expect(screen.getByText("Waiting")).toBeVisible();
    const bar = screen.getByRole("progressbar", { name: "Uploading Lease.pdf" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    act(() => {
      task("Lease.pdf").onProgress(41.6);
      task("Plan.pdf").onProgress(10);
    });
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(screen.getByRole("progressbar", { name: "Uploading Plan.pdf" })).toHaveAttribute(
      "aria-valuenow",
      "10",
    );
    await task("Lease.pdf").done("id-7");
    expect(states()).toEqual(["done", "uploading", "uploading"]);
    expect(upload).toHaveBeenCalledTimes(3);
    expect(onValueChange.mock.lastCall?.[0][0]).toMatchObject({ status: "done", value: "id-7" });
  });

  it("lets the others go on when one fails, and tries it again", async () => {
    const { upload, task } = setup();
    choose(lease, plan, sea);
    await task("Lease.pdf").fail(new Error("The folder is full."));
    await task("Plan.pdf").fail(new TypeError("Failed to fetch"));
    await task("Sea.png").done();
    expect(states()).toEqual(["error", "error", "done"]);
    expect(screen.getByText("The folder is full.")).toBeVisible();
    expect(screen.getByText("Upload failed")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Try Lease.pdf again" }));
    expect(states()).toEqual(["uploading", "error", "done"]);
    expect(upload).toHaveBeenCalledTimes(4);
    await task("Lease.pdf").done();
    expect(states()).toEqual(["done", "error", "done"]);
  });

  it("stops an upload whose file is removed, and all of them when it goes", async () => {
    const { task, unmount, onValueChange } = setup();
    choose(lease, plan);
    await userEvent.click(screen.getByRole("button", { name: "Cancel the upload of Lease.pdf" }));
    expect(task("Lease.pdf").signal.aborted).toBe(true);
    expect(task("Plan.pdf").signal.aborted).toBe(false);
    unmount();
    expect(task("Plan.pdf").signal.aborted).toBe(true);
    const calls = onValueChange.mock.calls.length;
    task("Plan.pdf").onProgress(50);
    await task("Plan.pdf").done();
    expect(onValueChange).toHaveBeenCalledTimes(calls);
  });

  it("speaks the end of an upload, and none of the steps between", async () => {
    vi.useFakeTimers();
    const { task } = setup();
    choose(lease);
    act(() => void vi.advanceTimersByTime(6000));
    const spoken = () =>
      [...document.querySelectorAll("[role=status]")].map((each) => each.textContent).join("");
    for (const percent of [10, 50, 90]) {
      act(() => task("Lease.pdf").onProgress(percent));
      act(() => void vi.advanceTimersByTime(600));
      expect(spoken()).toBe("");
    }
    await task("Lease.pdf").done();
    act(() => void vi.advanceTimersByTime(600));
    expect(spoken()).toBe("Lease.pdf: Uploaded");
  });
});

describe("FileUpload in a form", () => {
  const onFormSubmit = vi.fn();
  const setup = (props?: Partial<FileUploadProps>) =>
    render(
      <Form aria-label="Claim" onFormSubmit={onFormSubmit}>
        <Field name="files">
          <FieldLabel>Receipts</FieldLabel>
          <FileUpload multiple {...props} />
          <FieldDescription>One for each purchase.</FieldDescription>
          <FieldError />
        </Field>
        <button type="submit">Send</button>
        <button type="reset">Start again</button>
      </Form>,
    );
  const data = () =>
    new FormData(document.querySelector("form") as HTMLFormElement).getAll("files");
  const send = () => userEvent.click(screen.getByRole("button", { name: "Send" }));
  const error = () => document.querySelector("[data-slot=field-error]")?.textContent;
  beforeEach(() => onFormSubmit.mockReset());

  it("belongs to its Field, and is asked for when required", async () => {
    setup({ required: true });
    expect(screen.getByRole("group", { name: "Receipts" })).toBeInTheDocument();
    expect(trigger()).toHaveAccessibleDescription("One for each purchase.");
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(error()).toBeTruthy();
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(screen.getByRole("group")).toHaveAttribute("data-invalid");
    choose(lease);
    await waitFor(() => expect(error()).toBeUndefined());
    await send();
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it("sends files that are on the server by their value or id", () => {
    setup({
      defaultValue: [
        { id: "7", name: "Old.pdf" },
        { id: "8", name: "Older.pdf", value: "archive/8" },
      ],
    });
    expect(data()).toEqual(["7", "archive/8"]);
  });

  it("waits for uploads, says when one failed, and sends what the server gave", async () => {
    const { upload, task } = server();
    setup({ upload });
    choose(lease, plan);
    await send();
    expect(error()).toBe("Wait until all files are uploaded.");
    await task("Lease.pdf").done("a1");
    await task("Plan.pdf").fail();
    await send();
    expect(error()).toBe("Some files were not uploaded. Try again or remove them.");
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Remove Plan.pdf" }));
    await waitFor(() => expect(error()).toBeUndefined());
    expect(data()).toEqual(["a1"]);
    await send();
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
  });

  it("goes back to its default with the form", async () => {
    setup({ defaultValue: [{ id: "7", name: "Old.pdf" }], accept: ".pdf" });
    choose(lease, sea);
    expect(names()).toEqual(["Old.pdf", "Lease.pdf"]);
    expect(refused()).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(names()).toEqual(["Old.pdf"]));
    expect(refused()).toEqual([]);
    expect(error()).toBeUndefined();
  });

  it("passes axe", async () => {
    const { container } = setup({ defaultValue: [{ id: "7", name: "Old.pdf", size: 1200 }] });
    await expectNoA11yViolations(container);
  });
});

describe("the parts of a FileUpload", () => {
  it("draws items of your own, and says what becomes of them", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { upload, task } = server();
    render(
      <FileUpload multiple upload={upload}>
        <FileUploadTrigger>Add papers</FileUploadTrigger>
        <FileUploadList layout="grid">
          {(each) => (
            <FileUploadItem file={each}>
              <FileUploadItemPreview />
              <b>{each.name}</b>
              <FileUploadItemProgress />
              <FileUploadItemActions />
            </FileUploadItem>
          )}
        </FileUploadList>
      </FileUpload>,
    );
    choose(sea, lease);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(document.querySelector("img")).toHaveAttribute("src", "blob:made");
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
    await task("Sea.png").fail();
    await task("Lease.pdf").done();
    act(() => void vi.advanceTimersByTime(600));
    const said = [...document.querySelectorAll("li [data-slot=announcer]")];
    expect(said.map((each) => each.textContent)).toEqual([
      "Sea.png: Upload failed",
      "Lease.pdf: Uploaded",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Try Sea.png again" }));
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
  });

  it("keeps the focus in an item of your own when its file is tried again", async () => {
    const { upload, task } = server();
    render(
      <FileUpload upload={upload}>
        <FileUploadList>
          {(each) => (
            <FileUploadItem file={each}>
              <FileUploadItemActions />
            </FileUploadItem>
          )}
        </FileUploadList>
      </FileUpload>,
    );
    choose(lease);
    await task("Lease.pdf").fail();
    screen.getByRole("button", { name: "Try Lease.pdf again" }).focus();
    await userEvent.keyboard("{Enter}");
    // Not on the cross beside it: a second press on Enter would remove the file.
    expect(screen.getByRole("listitem")).toHaveFocus();
  });

  it("opens a file on the server in another tab, and shows a picture from there", () => {
    render(
      <FileUpload
        multiple
        defaultValue={[
          { id: "1", name: "Sea.png", url: "/files/sea.png", size: 10 },
          { id: "2", name: "Tour.mp4", url: "/files/tour.mp4", preview: "/files/tour.png" },
        ]}
      />,
    );
    const link = screen.getByRole("link", { name: /^Sea\.png/ });
    expect(link).toHaveAttribute("href", "/files/sea.png");
    expect(link).toHaveAttribute("target", "_blank");
    const pictures = [...document.querySelectorAll("img")].map((img) => img.getAttribute("src"));
    expect(pictures).toEqual(["/files/sea.png", "/files/tour.png"]);
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it("takes other words, a ref and a class, and draws on a server", () => {
    const ref = createRef<HTMLElement>();
    render(
      <FileUpload
        ref={ref}
        className="w-40"
        aria-label="Papiere"
        labels={{ choose: () => "Dateien wählen", rules: () => "" }}
        accept=".pdf"
      />,
    );
    expect(ref.current).toHaveClass("w-40");
    expect(screen.getByRole("group", { name: "Papiere" })).toBe(ref.current);
    expect(screen.getByRole("button")).toHaveTextContent("Dateien wählen");
    expect(document.querySelector("[data-slot=file-upload-rules]")).toBeNull();
    expect(renderToString(<FileUpload accept="image/png" maxSize={5e6} />)).toContain(
      "PNG, up to 5 MB",
    );
  });

  it("says where a lost part belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<FileUploadTrigger />)).toThrow("must stand inside a FileUpload");
    vi.mocked(console.error).mockRestore();
  });
});
