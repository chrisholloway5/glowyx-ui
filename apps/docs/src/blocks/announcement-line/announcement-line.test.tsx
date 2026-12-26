// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { AnnouncementLine } from "./announcement-line";
import * as data from "./announcement-line-data";

afterEach(cleanup);
beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-remembered-announcement-line");
});

testSectionContract(AnnouncementLine, {
  level: 0,
  looks: [
    { tone: "default" },
    { variant: "soft", closable: false },
    { message: { id: "plain", text: "We are closed on Friday." } },
  ],
  optional: { closable: false, message: { id: "plain", text: "We are closed on Friday." } },
  data,
});

const line = () => screen.queryByRole("region", { name: "Announcement" });
const close = () =>
  fireEvent.click(screen.getByRole("button", { name: "Close this announcement" }));
const other = { id: "spring", text: "The spring glazes are here." };

it("stays closed, and shows the next message all the same", async () => {
  const { unmount } = render(<AnnouncementLine />);
  close();
  await waitFor(() => expect(line()).toBeNull());
  unmount();
  const { rerender } = render(<AnnouncementLine />);
  expect(line()).toBeNull();
  rerender(<AnnouncementLine message={other} />);
  expect(line()?.textContent).toContain("The spring glazes are here.");
});

it("shows what can't be closed to those who have closed it before", async () => {
  const { rerender } = render(<AnnouncementLine message={other} />);
  close();
  await waitFor(() => expect(line()).toBeNull());
  rerender(<AnnouncementLine message={other} closable={false} />);
  expect(line()).not.toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

/** What the server's own script does with the page. */
const wake = (html: string) => {
  const script = /<script[^>]*>(.*?)<\/script>/s.exec(html)?.[1] ?? "";
  new Function(script)();
  return document.documentElement.getAttribute("data-remembered-announcement-line");
};

it("says to the page before the first paint whether it was closed", async () => {
  // An own one: what another test has closed is noted for this page.
  const third = { id: "summer", text: "We are away in August." };
  const html = renderToString(<AnnouncementLine message={third} nonce="abc" />);
  expect(html.indexOf("<script")).toBeLessThan(html.indexOf("We are away"));
  expect(html).toContain('nonce="abc"');
  expect(wake(html)).toBeNull();
  render(<AnnouncementLine message={third} />);
  close();
  // Written a moment later.
  await waitFor(() => expect(localStorage.getItem("announcement-line")).toContain("summer"));
  expect(wake(html)).toBe("true");
  document.documentElement.removeAttribute("data-remembered-announcement-line");
  expect(wake(renderToString(<AnnouncementLine message={other} />))).toBeNull();
});

it("lets no id out of the script, and sends none that nobody needs", () => {
  const html = renderToString(<AnnouncementLine message={{ ...other, id: "</script><b>" }} />);
  expect(html).not.toContain("</script><b>");
  expect(renderToString(<AnnouncementLine closable={false} />)).not.toContain("<script");
});

it("leaves nothing behind without a message", () => {
  const { container } = render(<AnnouncementLine message={null} />);
  expect(container.innerHTML).toBe("");
});
