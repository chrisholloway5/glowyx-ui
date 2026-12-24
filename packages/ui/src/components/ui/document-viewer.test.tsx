import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import "../../../test/server-render.js";
import { triggerResize } from "../../../test/observers.js";
import { type DocumentSource, DocumentSourceError } from "../../lib/pdf-source.js";
import {
  DocumentViewer,
  DocumentViewerPages,
  type DocumentViewerProps,
  DocumentViewerToolbar,
  useDocumentViewer,
} from "./document-viewer.js";

/** At a width of 832 px a page is 800 wide and 1000 high, and 16 px stand between two. */
const pictures = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    src: `/page-${i + 1}.png`,
    width: 800,
    height: 1000,
    text: `Words of page ${i + 1}`,
  }));

afterEach(() => {
  vi.useRealTimers();
});

let viewer: ReturnType<typeof useDocumentViewer>;
function Spy() {
  viewer = useDocumentViewer();
  return null;
}
const parts = (
  <>
    <DocumentViewerToolbar />
    <DocumentViewerPages />
    <Spy />
  </>
);

const scroller = () => screen.getByRole("group", { name: "Pages" });
function measure(width = 832, height = 600) {
  act(() => triggerResize(scroller(), width, height));
}
function scrollTo(top: number) {
  scroller().scrollTop = top;
  fireEvent.scroll(scroller());
}
const drawn = () =>
  [...scroller().querySelectorAll("img")].map((image) => image.getAttribute("src"));
const field = () => screen.getByRole("textbox", { name: "Page" });

function show(props: Partial<DocumentViewerProps> = {}) {
  const result = render(
    <DocumentViewer {...({ pages: pictures(12), ...props } as DocumentViewerProps)}>
      {parts}
    </DocumentViewer>,
  );
  if (screen.queryByRole("group", { name: "Pages" })) measure();
  return result;
}

/** A document that a test opens and refuses by hand. */
function stub({ pages = 3, text }: { pages?: number; text?: DocumentSource["text"] } = {}) {
  let answer: { resolve: () => void; reject: (error: unknown) => void } = {
    resolve() {},
    reject() {},
  };
  const source = {
    load: vi.fn(
      () =>
        new Promise<Awaited<ReturnType<DocumentSource["load"]>>>((resolve, reject) => {
          answer = {
            resolve: () =>
              resolve({
                pages: Array.from({ length: pages }, () => ({ width: 800, height: 1000 })),
                title: "House rules",
                outline: [{ title: "Quiet hours", page: 2, children: [] }],
              }),
            reject,
          };
        }),
    ),
    draw: vi.fn((..._args: Parameters<DocumentSource["draw"]>) => Promise.resolve()),
    destroy: vi.fn(),
    ...(text && { text }),
  };
  return {
    source,
    open: () => act(async () => answer.resolve()),
    fail: (error: unknown) => act(async () => answer.reject(error)),
  };
}

it("draws the pages in view and one on either side, and boxes for all others", () => {
  show();
  expect(screen.getAllByRole("group", { name: /^Page \d+ of 12$/ })).toHaveLength(12);
  expect(drawn()).toEqual(["/page-1.png", "/page-2.png"]);
  // Page 5 begins at 16 + 4 * 1016.
  scrollTo(4100);
  expect(drawn()).toEqual(["/page-4.png", "/page-5.png", "/page-6.png"]);
  expect(field()).toHaveValue("5");
});

it("follows the page that fills most of the view, and says so once it rests", () => {
  vi.useFakeTimers();
  const onPageChange = vi.fn();
  show({ onPageChange });
  scrollTo(700);
  // Page 1 has 316 px of the 600, page 2 the rest.
  expect(onPageChange).not.toHaveBeenCalled();
  scrollTo(740);
  expect(onPageChange).toHaveBeenLastCalledWith(2);
  scrollTo(2100);
  expect(onPageChange).toHaveBeenLastCalledWith(3);
  act(() => vi.advanceTimersByTime(600));
  expect(screen.getByRole("status")).toHaveTextContent("Page 3 of 12");
});

it("holds a number out of range, and leaves alone what is no number", async () => {
  const user = userEvent.setup();
  show();
  await user.clear(field());
  await user.type(field(), "900{Enter}");
  expect(field()).toHaveValue("12");
  expect(scroller().scrollTop).toBe(11 * 1016);
  expect(screen.getByRole("button", { name: "Next page" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await user.clear(field());
  await user.type(field(), "four{Enter}");
  expect(field()).toHaveValue("12");
  await user.clear(field());
  await user.type(field(), "3{Escape}");
  expect(field()).toHaveValue("12");
});

it("keeps the middle of the view when it zooms, and the page when the frame gets another size", async () => {
  const user = userEvent.setup();
  const onZoomChange = vi.fn();
  show({ onZoomChange });
  scrollTo(1332);
  // 1632 is the middle: 600 px down page 2, whose top is at 1032.
  await user.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(onZoomChange).toHaveBeenLastCalledWith(1.1);
  // Page 2 now begins at 1132, and 660 px down it is the same place.
  expect(scroller().scrollTop).toBeCloseTo(1132 + 660 - 300);
  await user.click(screen.getByRole("button", { name: "Zoom: 110%" }));
  await user.click(await screen.findByRole("menuitemradio", { name: "Fit width" }));
  expect(scroller().scrollTop).toBeCloseTo(1332);
  measure(432);
  // Half as large: the middle is 300 px down page 2, which begins at 532.
  expect(scroller().scrollTop).toBeCloseTo(532 + 300 - 300);
  expect(viewer.scale).toBe(0.5);
});

function Owner() {
  const [page, setPage] = useState(2);
  return (
    <>
      <DocumentViewer pages={pictures(12)} page={page} onPageChange={setPage} />
      <button type="button" onClick={() => setPage(7)}>
        The prices
      </button>
      <output>{page}</output>
    </>
  );
}

it("goes where its owner says, and tells them where one has scrolled to", async () => {
  const user = userEvent.setup();
  render(<Owner />);
  measure();
  expect(scroller().scrollTop).toBe(1016);
  scrollTo(4100);
  expect(screen.getByText("5")).toBeInTheDocument();
  expect(scroller().scrollTop).toBe(4100);
  await user.click(screen.getByRole("button", { name: "The prices" }));
  expect(scroller().scrollTop).toBe(6 * 1016);
});

it("shows one page at a time, and turns over at its end", () => {
  show({ layout: "single", pages: pictures(3) });
  const box = scroller();
  Object.defineProperties(box, {
    clientHeight: { value: 600 },
    scrollHeight: { value: 1032 },
    clientWidth: { value: 832 },
    scrollWidth: { value: 832 },
  });
  expect(screen.getAllByRole("group", { name: /^Page \d/ })).toHaveLength(1);
  // There is more of this page below.
  fireEvent.keyDown(box, { key: "PageDown" });
  expect(viewer.page).toBe(1);
  scrollTo(432);
  fireEvent.keyDown(box, { key: "PageDown" });
  expect(viewer.page).toBe(2);
  expect(box.scrollTop).toBe(0);
  fireEvent.keyDown(box, { key: "PageUp" });
  expect(viewer.page).toBe(1);
  expect(box.scrollTop).toBe(432);
  fireEvent.keyDown(box, { key: "End" });
  expect(viewer.page).toBe(3);
  fireEvent.keyDown(box, { key: "ArrowLeft" });
  expect(viewer.page).toBe(2);
  fireEvent.keyDown(box, { key: "-" });
  expect(viewer.zoom).toBe(0.9);
});

it("turns two facing pages at once", async () => {
  const user = userEvent.setup();
  show({ layout: "facing", pages: pictures(6) });
  const next = screen.getByRole("button", { name: "Next page" });
  await user.click(next);
  expect(viewer.page).toBe(2);
  await user.click(next);
  expect(viewer.page).toBe(4);
  await user.click(next);
  expect(viewer.page).toBe(6);
  expect(next).toHaveAttribute("aria-disabled", "true");
});

it("has the words of a page, or says that it has none", () => {
  show({
    pages: [...pictures(1), { src: "/scan.png", width: 800, height: 1000 }],
  });
  expect(screen.getByText("Words of page 1")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "This page is a picture without text." })).toHaveAttribute(
    "src",
    "/scan.png",
  );
});

it("draws pages at the size they are seen, frees their canvases, and their document in the end", async () => {
  vi.useFakeTimers();
  const { source, open } = stub({ pages: 12, text: async () => [] });
  const { container, unmount } = show({ source, pages: undefined } as never);
  await open();
  expect(screen.getByRole("region", { name: "House rules" })).toBeInTheDocument();
  expect(viewer.outline).toHaveLength(1);
  // Nothing before it is measured.
  expect(source.draw).not.toHaveBeenCalled();
  measure(432);
  expect(source.draw.mock.calls.map(([index, , scale]) => [index, scale])).toEqual([
    [0, 0.5],
    [1, 0.5],
    [2, 0.5],
  ]);
  await act(async () => {});
  expect(screen.getAllByRole("img", { name: /without text/ })).toHaveLength(3);

  // Several steps of the zoom are one drawing, once they rest.
  source.draw.mockClear();
  act(() => viewer.zoomTo(1));
  act(() => viewer.zoomTo(2));
  expect(source.draw).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(200));
  expect(new Set(source.draw.mock.calls.map(([, , scale]) => scale))).toEqual(new Set([2]));

  const canvas = container.querySelector("canvas") as HTMLCanvasElement;
  canvas.width = 800;
  act(() => viewer.goToPage(9));
  expect(canvas.isConnected).toBe(false);
  expect(canvas.width).toBe(0);
  unmount();
  expect(source.destroy).toHaveBeenCalled();
});

it("lays the words over a drawn page, each line as one", async () => {
  const { source, open } = stub({
    pages: 1,
    text: async () => [
      { text: "Quiet from ten\n", x: 40, y: 50, width: 300, height: 20 },
      { text: "until six", x: 40, y: 80, width: 200, height: 20 },
    ],
  });
  show({ source, pages: undefined } as never);
  await open();
  measure();
  const line = await screen.findByText("Quiet from ten");
  expect(line.style.left).toContain("* 40");
  expect(line.nextElementSibling?.tagName).toBe("BR");
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});

it.each([
  ["broken", /damaged/],
  ["not-found", /wasn’t found/],
  ["cross-origin", /another site/],
] as const)("says that a document is %s, with a link to the file", async (reason, sentence) => {
  const { source, fail, open } = stub();
  const user = userEvent.setup();
  show({ source, pages: undefined, href: "/rules.pdf" } as never);
  expect(screen.getByRole("link", { name: "Open the file" })).toHaveAttribute("href", "/rules.pdf");
  await fail(new DocumentSourceError(reason));
  expect(screen.getByRole("alert")).toHaveTextContent(sentence);
  expect(screen.getByRole("link", { name: "Open the file" })).toBeInTheDocument();
  const retry = screen.queryByRole("button", { name: "Try again" });
  expect(retry !== null).toBe(reason === "not-found");
  if (!retry) return;
  await user.click(retry);
  await open();
  expect(scroller()).toBeInTheDocument();
});

it("asks for a password, says when it is wrong, and goes on to the pages", async () => {
  const user = userEvent.setup();
  const { source, fail, open } = stub();
  show({ source, pages: undefined } as never);
  await fail(new DocumentSourceError("password"));
  const input = screen.getByLabelText("Password");
  expect(input).not.toBeInvalid();
  await user.type(input, "guess{Enter}");
  expect(source.load).toHaveBeenLastCalledWith(expect.any(AbortSignal), "guess");
  await fail(new DocumentSourceError("password"));
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("That password isn’t right. Try again.");
  // The wrong one is marked, so that the next takes its place.
  await user.keyboard("linden");
  await user.click(screen.getByRole("button", { name: "Open" }));
  input.focus();
  await open();
  expect(source.load).toHaveBeenLastCalledWith(expect.any(AbortSignal), "linden");
  expect(scroller()).toHaveFocus();
});

it("begins another document at its first page", async () => {
  const [one, two] = [stub({ pages: 5 }), stub({ pages: 9 })];
  const { rerender } = render(<DocumentViewer source={one.source}>{parts}</DocumentViewer>);
  await one.open();
  measure();
  act(() => viewer.goToPage(4));
  act(() => viewer.setHighlights([{ page: 4, x: 0, y: 0, width: 10, height: 10 }]));
  rerender(<DocumentViewer source={two.source}>{parts}</DocumentViewer>);
  expect(viewer.status).toBe("loading");
  expect(one.source.destroy).toHaveBeenCalled();
  await two.open();
  expect([viewer.page, viewer.pageCount, viewer.highlights]).toEqual([1, 9, []]);
});

it("turns the pages, and goes to a place on a turned one", () => {
  show();
  act(() => viewer.rotateTo(90));
  // 800 wide and 640 high now, with 16 px between them.
  act(() => viewer.goToPage(2, { x: 400, y: 0 }));
  expect(viewer.rotation).toBe(90);
  expect(scroller().scrollTop).toBeCloseTo(16 + 656 + 320 - 180);
  act(() => viewer.rotateTo(-90));
  expect(viewer.rotation).toBe(270);
});

it("offers only the tools it is asked for, and those for the file only with one", () => {
  show({ tools: ["page", "download", "print"], href: "/rules.pdf", fileName: "House rules.pdf" });
  const bar = within(screen.getByRole("group", { name: "Tools" }));
  expect(bar.getByRole("link", { name: "Download" })).toHaveAttribute(
    "download",
    "House rules.pdf",
  );
  expect(bar.getByRole("link", { name: "Print from a new tab" })).toHaveAttribute(
    "target",
    "_blank",
  );
  expect(bar.queryByRole("button", { name: "Zoom in" })).not.toBeInTheDocument();
});

it("lays what one wants over the pages that are drawn", () => {
  show({ renderOverlay: ({ page, width }) => <p>{`Mark on ${page}, ${width}`}</p> });
  expect(screen.getAllByText(/^Mark on/).map((mark) => mark.textContent)).toEqual([
    "Mark on 1, 800",
    "Mark on 2, 800",
  ]);
});

it("has no pages to show in an empty document", () => {
  show({ pages: [] });
  expect(screen.getByText("This document has no pages.")).toBeInTheDocument();
  expect(field()).toBeDisabled();
});

it("draws the pages around the first one on a server, as large as they will be", () => {
  const html = renderToString(<DocumentViewer pages={pictures(9)} defaultPage={5} />);
  // React also asks for them ahead, so each is there twice.
  expect([...new Set(html.match(/page-\d/g))]).toEqual(["page-4", "page-5", "page-6"]);
  expect(html).toContain("(100cqw - 32px) / 800");
});

it("loads a document again after StrictMode has let it go", async () => {
  const { source, open } = stub();
  render(
    <StrictMode>
      <DocumentViewer source={source}>{parts}</DocumentViewer>
    </StrictMode>,
  );
  await open();
  expect(viewer.pageCount).toBe(3);
});

it("goes to a page that was asked for while the document was on its way", async () => {
  const { source, open } = stub({ pages: 9 });
  show({ source, pages: undefined } as never);
  act(() => viewer.goToPage(7));
  await open();
  expect(viewer.page).toBe(7);
  measure();
  expect(scroller().scrollTop).toBe(6 * 1016);
});

it("begins another document where its owner says", async () => {
  const [one, two] = [stub({ pages: 5 }), stub({ pages: 9 })];
  const onPageChange = vi.fn();
  const at = (source: DocumentSource, page: number) => (
    <DocumentViewer source={source} page={page} onPageChange={onPageChange}>
      {parts}
    </DocumentViewer>
  );
  const { rerender } = render(at(one.source, 2));
  await one.open();
  rerender(at(two.source, 6));
  await two.open();
  expect(viewer.page).toBe(6);
  expect(onPageChange).not.toHaveBeenCalled();
  // With the number from the last document it begins at its own first page.
  rerender(at(one.source, 6));
  expect(onPageChange).toHaveBeenLastCalledWith(1);
});

it("doesn't go back to where the wheel could zoom no further", () => {
  show({ defaultZoom: 5 });
  fireEvent.wheel(scroller(), { ctrlKey: true, deltaY: -100 });
  expect(viewer.zoom).toBe(5);
  scrollTo(16_000);
  expect(viewer.page).toBe(4);
  act(() => viewer.zoomOut());
  expect(viewer.page).toBe(4);
  // The middle of the view was 1236 of the 5000 px down page 4, which now begins at 12064.
  expect(scroller().scrollTop).toBeCloseTo(12_064 + (1236 * 4) / 5 - 300);
});

it("scrolls on when its owner passes the same pages in a new list", () => {
  const { rerender } = show();
  scrollTo(2100);
  // The browser is further already than it has told.
  scroller().scrollTop = 2300;
  rerender(<DocumentViewer pages={pictures(12)}>{parts}</DocumentViewer>);
  expect(scroller().scrollTop).toBe(2300);
  rerender(<DocumentViewer pages={pictures(5)}>{parts}</DocumentViewer>);
  expect(viewer.pageCount).toBe(5);
});

it("has no line at the end of its menu", async () => {
  const user = userEvent.setup();
  show({ tools: ["page", "zoom"] });
  await user.click(screen.getByRole("button", { name: "More tools" }));
  expect(await screen.findByRole("menuitem", { name: "Zoom in" })).toBeInTheDocument();
  expect(screen.queryByRole("separator")).not.toBeInTheDocument();
});
