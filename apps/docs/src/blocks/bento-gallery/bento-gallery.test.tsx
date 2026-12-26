// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { BentoGallery } from "./bento-gallery";
import * as data from "./bento-gallery-data";

afterEach(cleanup);

const { labels, pictures, words } = data;

testSectionContract(BentoGallery, {
  looks: [],
  optional: { description: null, more: null, words: null },
  data,
  later: [
    labels.viewer,
    labels.close,
    labels.previous,
    labels.next,
    labels.zoomIn,
    labels.zoomOut,
    labels.loading,
    labels.error,
    labels.thumbnails,
    labels.caption,
    labels.count(1, pictures.length),
  ],
});

const tiles = () =>
  within(screen.getByRole("list", { name: labels.list })).getAllByRole("listitem");
const many = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    src: `/${index}.jpg`,
    alt: `Picture ${index + 1}`,
    width: 1200,
    height: 800,
  }));

it("names each picture by what it shows and by its caption, and puts the words after the third", () => {
  render(<BentoGallery />);
  const all = tiles();
  expect(all).toHaveLength(pictures.length + 1);
  expect(all[3]?.textContent).toContain(words.title);
  const [first] = pictures;
  const link = screen.getByRole("link", { name: `${first?.alt} ${first?.caption}` });
  // Without a script the file opens.
  expect(link.getAttribute("href")).toBe(first?.src);
});

it("closes to a full rectangle with any number of pictures", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  for (let count = 1; count <= 12; count++) {
    const { unmount } = render(<BentoGallery pictures={many(count)} />);
    expect(tiles(), `${count}`).toHaveLength(Math.min(count, 9) + 1);
    unmount();
    render(<BentoGallery pictures={many(count)} words={null} />);
    expect(tiles(), `${count}`).toHaveLength(Math.min(count, 9));
    cleanup();
  }
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});

it("opens all pictures at the one that was pressed, in your words", async () => {
  render(
    <BentoGallery
      pictures={many(12)}
      labels={{ count: (at, count) => `Bild ${at} von ${count}`, close: "Schließen" }}
    />,
  );
  fireEvent.click(screen.getByRole("link", { name: "Picture 5" }));
  const dialog = await waitFor(() => screen.getByRole("dialog", { name: labels.viewer }));
  expect(within(dialog).getByText("Bild 5 von 12")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Schließen" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("takes one picture twice, as a stand-in for those that are still missing", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const [picture] = pictures;
  render(<BentoGallery pictures={[picture, picture, picture] as typeof pictures} />);
  expect(log).not.toHaveBeenCalled();
  log.mockRestore();
});
