import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type UseFileDropOptions, useFileDrop } from "./use-file-drop.js";

const onFiles = vi.fn();
const onOuter = vi.fn();
afterEach(() => {
  onFiles.mockReset();
  onOuter.mockReset();
  vi.useRealTimers();
});

type Options = Partial<UseFileDropOptions>;

function Area({
  name = "area",
  children,
  ...options
}: Options & { name?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { over, fits } = useFileDrop(ref, { onFiles, ...options });
  return (
    <div ref={ref} data-testid={name} data-over={over} data-fits={`${fits}`}>
      <p>Drop here</p>
      <input aria-label={`${name} text`} />
      {children}
    </div>
  );
}

function Page(options: Options) {
  const { over } = useFileDrop("page", { onFiles: onOuter, ...options });
  return <p data-testid="page" data-over={over} />;
}

const draw = (ui: ReactNode = <Area />) => {
  render(
    <>
      {ui}
      <p>Beside</p>
    </>,
    { wrapper: StrictMode },
  );
  return screen.queryByTestId("area") as HTMLElement;
};

const png = new File(["1"], "sea.png", { type: "image/png" });
const pdf = new File(["2"], "plan.pdf", { type: "application/pdf" });

interface Entry {
  isDirectory: boolean;
  name: string;
}

function dataOf(files: File[], { text = "", entries = [] as (Entry | null)[] } = {}) {
  return {
    types: [...(text ? ["text/plain"] : []), ...(files.length ? ["Files"] : [])],
    files,
    items: files.map((file, index) => ({
      kind: "file",
      type: file.type,
      getAsFile: () => file,
      webkitGetAsEntry: () => entries[index] ?? null,
    })),
    getData: () => text,
    dropEffect: "none",
  };
}

type Kind = "dragEnter" | "dragOver" | "dragLeave" | "drop";
/** Whether the browser was kept from doing what it does. */
function drag(kind: Kind, element: Element, dataTransfer: object = dataOf([png])): boolean {
  const event = createEvent[kind](element, { dataTransfer });
  fireEvent(element, event);
  return event.defaultPrevented;
}
const paste = (element: Element, clipboardData: object) =>
  !fireEvent.paste(element, { clipboardData });

const folder = (name: string, path: string, inside: object[]) => ({
  isDirectory: true,
  name,
  fullPath: path,
  createReader: () => {
    // Two at a time, as browsers give a hundred at a time.
    const left = [...inside];
    return { readEntries: (done: (some: object[]) => void) => done(left.splice(0, 2)) };
  },
});
const inFolder = (file: File, path: string) => ({
  isDirectory: false,
  name: file.name,
  fullPath: path,
  file: (done: (file: File) => void) => done(file),
});

describe("useFileDrop", () => {
  it("shows files above it, without a flicker over what is inside", () => {
    const area = draw();
    const text = screen.getByText("Drop here");
    drag("dragEnter", area);
    expect(area).toHaveAttribute("data-over", "true");
    drag("dragEnter", text);
    drag("dragLeave", area);
    expect(area).toHaveAttribute("data-over", "true");
    drag("dragEnter", screen.getByText("Beside"));
    drag("dragLeave", text);
    expect(area).toHaveAttribute("data-over", "false");
    // Escape, or out of the window.
    drag("dragEnter", text);
    drag("dragLeave", text);
    expect(area).toHaveAttribute("data-over", "false");
  });

  it("forgets files of which it hears no more", () => {
    vi.useFakeTimers();
    const area = draw();
    drag("dragOver", area);
    act(() => void vi.advanceTimersByTime(900));
    drag("dragOver", area);
    act(() => void vi.advanceTimersByTime(900));
    expect(area).toHaveAttribute("data-over", "true");
    act(() => void vi.advanceTimersByTime(100));
    expect(area).toHaveAttribute("data-over", "false");
  });

  it("keeps the page when files are dropped beside it, also while it is off", () => {
    draw(<Area enabled={false} />);
    for (const place of [screen.getByText("Beside"), screen.getByTestId("area")]) {
      const data = { ...dataOf([png]), dropEffect: "copy" };
      expect(drag("dragOver", place, data)).toBe(true);
      expect(data.dropEffect).toBe("none");
      expect(drag("drop", place)).toBe(true);
    }
    expect(onFiles).not.toHaveBeenCalled();
    expect(screen.getByTestId("area")).toHaveAttribute("data-over", "false");
  });

  it("isn't put off by a drag whose end came after it was unmounted", () => {
    const { unmount } = render(<Area name="first" />);
    fireEvent.dragStart(document.body);
    unmount();
    fireEvent.dragEnd(document.body);
    const area = draw();
    expect(drag("dragOver", area)).toBe(true);
    expect(area).toHaveAttribute("data-over", "true");
  });

  it("lets text, links and the page's own pictures pass by", () => {
    const area = draw(
      <Area>
        <img alt="A boat" src="data:," />
      </Area>,
    );
    expect(drag("dragOver", area, dataOf([], { text: "Hello" }))).toBe(false);
    const own = screen.getByRole("img");
    fireEvent.dragStart(own);
    expect(drag("dragOver", area)).toBe(false);
    fireEvent.dragEnd(own);
    expect(drag("dragOver", area)).toBe(true);
  });

  it("leaves files to the inner of two areas, to a file input, and to other people's areas", () => {
    draw(
      <>
        <Page />
        <Area name="area" onFiles={onOuter}>
          <Area name="inner" />
          <input type="file" aria-label="Choose" />
        </Area>
        <section aria-label="Theirs" onDrop={(event) => event.preventDefault()} />
      </>,
    );
    const inner = screen.getByTestId("inner");
    drag("dragOver", inner);
    expect(inner).toHaveAttribute("data-over", "true");
    expect(screen.getByTestId("area")).toHaveAttribute("data-over", "false");
    drag("drop", inner);
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(drag("drop", screen.getByLabelText("Choose"))).toBe(false);
    drag("drop", screen.getByRole("region", { name: "Theirs" }));
    expect(onOuter).not.toHaveBeenCalled();
    drag("dragOver", screen.getByText("Beside"));
    expect(screen.getByTestId("page")).toHaveAttribute("data-over", "true");
    drag("drop", screen.getByText("Beside"));
    expect(onOuter.mock.calls).toEqual([[[png], { source: "drop", refused: [] }]]);
  });

  it("tells refused files apart", () => {
    const { rerender } = render(<Area accept="image/*" />);
    const area = screen.getByTestId("area");
    drag("drop", area, dataOf([pdf, png]));
    expect(onFiles).toHaveBeenLastCalledWith([png], { source: "drop", refused: [pdf] });
    rerender(<Area multiple={false} accept="image/*" />);
    const second = new File(["3"], "hill.png", { type: "image/png" });
    drag("drop", area, dataOf([pdf, png, second]));
    expect(onFiles).toHaveBeenLastCalledWith([png], { source: "drop", refused: [pdf, second] });
    // A folder comes as a file that can't be read.
    rerender(<Area />);
    const album = new File([], "Album");
    drag("drop", area, dataOf([album], { entries: [folder("Album", "/Album", [])] }));
    expect(onFiles).toHaveBeenLastCalledWith([], { source: "drop", refused: [album] });
  });

  it("says whether held files fit, as far as their types tell", () => {
    const { rerender } = render(<Area accept="image/*" />);
    const area = screen.getByTestId("area");
    const fits = (...files: File[]) => {
      drag("dragOver", area, dataOf(files));
      return area.getAttribute("data-fits");
    };
    expect(area).toHaveAttribute("data-fits", "undefined");
    expect(fits(png)).toBe("true");
    expect(fits(pdf)).toBe("false");
    expect(fits(png, pdf)).toBe("undefined");
    expect(fits(new File([], "Album"))).toBe("undefined");
    rerender(<Area accept="image/*,.txt" />);
    expect(fits(pdf)).toBe("undefined");
    rerender(<Area />);
    expect(fits(pdf)).toBe("true");
  });

  it("takes pasted files where the focus is, and leaves a copied table as text", () => {
    draw(
      <>
        <Page paste />
        <Area paste />
      </>,
    );
    const field = screen.getByRole("textbox");
    expect(paste(field, dataOf([png], { text: "Name\tAge\nAda\t36" }))).toBe(false);
    expect(onFiles).not.toHaveBeenCalled();
    expect(paste(field, dataOf([png]))).toBe(true);
    expect(onFiles).toHaveBeenLastCalledWith([png], { source: "paste", refused: [] });
    // On a Mac a copied file brings its name along.
    expect(paste(document.body, dataOf([png], { text: "sea.png" }))).toBe(true);
    expect(onOuter).toHaveBeenCalledTimes(1);
  });

  it("doesn't listen to pasting unless it is asked to", () => {
    draw();
    expect(paste(screen.getByRole("textbox"), dataOf([png]))).toBe(false);
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("reads a folder whole and in order", async () => {
    const pages = [10, 2, 1].map((n) => new File([`${n}`], `page ${n}.txt`));
    const junk = new File([""], ".DS_Store");
    const book = folder("Book", "/Book", [
      ...pages.map((file) => inFolder(file, `/Book/${file.name}`)),
      inFolder(junk, "/Book/.DS_Store"),
      folder("Art", "/Book/Art", [inFolder(png, "/Book/Art/sea.png")]),
    ]);
    const area = draw(<Area folders />);
    drag("drop", area, dataOf([new File([], "Book"), pdf], { entries: [book, null] }));
    await waitFor(() => expect(onFiles).toHaveBeenCalledTimes(1));
    const [files] = onFiles.mock.calls[0] as [File[]];
    expect(files.map(({ name }) => name)).toEqual([
      "sea.png",
      "page 1.txt",
      "page 2.txt",
      "page 10.txt",
      "plan.pdf",
    ]);
    expect(files[0]?.webkitRelativePath).toBe("Book/Art/sea.png");
  });

  it("calls nobody who is gone by the time a folder is read", async () => {
    const { unmount } = render(<Area folders />);
    const book = folder("Book", "/Book", [inFolder(png, "/Book/sea.png")]);
    drag("drop", screen.getByTestId("area"), dataOf([new File([], "Book")], { entries: [book] }));
    unmount();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onFiles).not.toHaveBeenCalled();
  });
});
