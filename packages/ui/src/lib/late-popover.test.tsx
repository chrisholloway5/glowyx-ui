import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

// The parts are kept once they are there, so each test begins with a fresh module.
beforeEach(async () => {
  vi.resetModules();
  vi.doUnmock("../components/ui/popover.js");
  // Read once, or a busy computer would do so within a test's wait. A piece still gets it only after its first drawing.
  await import("../components/ui/popover.js");
});

const example = async () => {
  const { LatePopover } = await import("./late-popover.js");
  return (
    <LatePopover aria-label="About delivery" trigger={<button type="button">Why?</button>}>
      It depends on the country.
    </LatePopover>
  );
};

it("opens with the first press, also when that comes before the popover", async () => {
  const user = userEvent.setup();
  render(await example());
  const early = screen.getByRole("button", { name: "Why?" });
  expect(early.getAttribute("aria-expanded")).toBe("false");
  early.click();
  expect((await screen.findByRole("dialog", { name: "About delivery" })).textContent).toContain(
    "It depends on the country.",
  );
  // One press opens it. A second one, for the second time it was asked for, would shut it again.
  await new Promise((done) => setTimeout(done, 50));
  expect(screen.getByRole("dialog", { name: "About delivery" })).toBeTruthy();
  await user.keyboard("{Escape}");
  await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Why?" }));
});

it("leaves the focus on the button when the popover arrives", async () => {
  render(await example());
  const early = screen.getByRole("button", { name: "Why?" });
  early.focus();
  await vi.waitFor(() => expect(early.isConnected).toBe(false));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Why?" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("tries again with the next press when it couldn't be loaded", async () => {
  const lost = vi.fn(() => {
    throw new Error("no network");
  });
  vi.doMock("../components/ui/popover.js", lost);
  render(await example());
  await vi.waitFor(() => expect(lost).toHaveBeenCalledOnce());
  await new Promise((done) => setTimeout(done, 50));
  vi.doUnmock("../components/ui/popover.js");
  screen.getByRole("button", { name: "Why?" }).click();
  expect(await screen.findByRole("dialog", { name: "About delivery" })).toBeTruthy();
});

it("is a button in the server's page, and says that it opens something", async () => {
  const html = renderToString(await example());
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).toContain("Why?");
});

it("takes the server's button over as it is, also when the popover is there already", async () => {
  // As on a page with several of them: the first one fetches it while React hasn't come to the others.
  const piece = await example();
  const html = renderToString(piece);
  const first = render(piece);
  const early = screen.getByRole("button", { name: "Why?" });
  await vi.waitFor(() => expect(early.isConnected).toBe(false));
  first.unmount();
  const page = document.createElement("div");
  document.body.append(page);
  page.innerHTML = html;
  const onRecoverableError = vi.fn();
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  const root = await act(async () => hydrateRoot(page, piece, { onRecoverableError }));
  expect(said.mock.calls).toEqual([]);
  expect(onRecoverableError).not.toHaveBeenCalled();
  said.mockRestore();
  act(() => root.unmount());
  page.remove();
});

it("fetches nothing for a button that can't be seen, until it is pressed", async () => {
  // As the one for narrow windows in a wide one. jsdom hides nothing, and doesn't know the question.
  const hidden = vi.fn(() => false);
  HTMLElement.prototype.checkVisibility = hidden;
  const fetched = vi.fn();
  vi.doMock("../components/ui/popover.js", async (original) => {
    fetched();
    return original();
  });
  try {
    render(await example());
    await new Promise((done) => setTimeout(done, 50));
    expect(hidden).toHaveBeenCalled();
    expect(fetched).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "Why?" }).click();
    expect(await screen.findByRole("dialog", { name: "About delivery" })).toBeTruthy();
  } finally {
    Reflect.deleteProperty(HTMLElement.prototype, "checkVisibility");
  }
});
