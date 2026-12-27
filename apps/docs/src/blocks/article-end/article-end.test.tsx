// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ArticleEnd } from "./article-end";
import * as data from "./article-end-data";

// A device that can share: where it can't, its button goes when the script arrives.
beforeAll(() => {
  Object.defineProperty(navigator, "share", { value: async () => {}, configurable: true });
});
beforeEach(() => localStorage.clear());
afterEach(cleanup);

const { labels } = data;
testSectionContract(ArticleEnd, {
  landmark: "none",
  level: 0,
  looks: [{ share: null, topics: [] }],
  optional: { topics: [], share: null, question: false, older: null, newer: null },
  data,
  later: [
    labels.copied,
    labels.notCopied,
    labels.missing,
    labels.reader,
    labels.send,
    labels.thanks,
    labels.failed,
    labels.retry,
    data.article,
  ],
});

it("asks what was missing after a No, and nothing after a Yes", async () => {
  render(<ArticleEnd />);
  fireEvent.click(screen.getByRole("radio", { name: labels.no }));
  expect(await screen.findByText(labels.missing)).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: labels.yes }));
  await waitFor(() => expect(screen.queryByText(labels.missing)).toBeNull());
  expect(await screen.findByText(labels.thanks)).toBeTruthy();
});

it("asks once below each piece", async () => {
  const { unmount } = render(<ArticleEnd article="one" />);
  fireEvent.click(screen.getByRole("radio", { name: labels.yes }));
  await screen.findByText(labels.thanks);
  unmount();
  const again = render(<ArticleEnd article="one" />);
  await waitFor(() => expect(screen.queryByText(labels.question)).toBeNull());
  again.unmount();
  render(<ArticleEnd article="two" />);
  expect(await screen.findByText(labels.question)).toBeTruthy();
});

it("has no landmark for pieces that aren't there", () => {
  render(<ArticleEnd older={null} newer={null} />);
  expect(screen.queryByRole("navigation")).toBeNull();
});
