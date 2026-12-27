import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

// The parts are kept once they are there, so each test begins with a fresh module.
beforeEach(async () => {
  vi.resetModules();
  vi.doUnmock("../components/ui/menu.js");
  // Read once, or a busy computer would do so within a test's wait. A piece still gets it only after its first drawing.
  await import("../components/ui/menu.js");
});

const example = async (props: { onOpen?: () => void; onCopy?: () => void } = {}) => {
  const { LateMenu } = await import("./late-menu.js");
  return (
    <LateMenu
      align="end"
      trigger={
        <button type="button" onClick={props.onOpen}>
          More
        </button>
      }
    >
      {({ MenuItem }) => <MenuItem onClick={props.onCopy}>Copy</MenuItem>}
    </LateMenu>
  );
};

it("opens for a press that comes before the menu, and calls the button's own handler once", async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  const onCopy = vi.fn();
  render(await example({ onOpen, onCopy }));
  const early = screen.getByRole("button", { name: "More" });
  expect(early.getAttribute("aria-haspopup")).toBe("menu");
  expect(early.getAttribute("aria-expanded")).toBe("false");
  early.click();
  await user.click(await screen.findByRole("menuitem", { name: "Copy" }));
  expect(onOpen).toHaveBeenCalledOnce();
  expect(onCopy).toHaveBeenCalledOnce();
});

it("leaves its button there while a finger is on it, or the press would be lost", async () => {
  render(await example());
  const early = screen.getByRole("button", { name: "More" });
  fireEvent.pointerDown(early);
  await import("../components/ui/menu.js");
  await new Promise((done) => setTimeout(done, 50));
  expect(early.isConnected).toBe(true);
  fireEvent.pointerUp(early);
  fireEvent.click(early);
  expect(await screen.findByRole("menuitem", { name: "Copy" })).toBeTruthy();
});

it("changes its button once a finger has left it without a press", async () => {
  render(await example());
  const early = screen.getByRole("button", { name: "More" });
  fireEvent.pointerDown(early);
  await import("../components/ui/menu.js");
  fireEvent.pointerUp(document.body);
  await vi.waitFor(() => expect(early.isConnected).toBe(false));
  expect(screen.queryByRole("menu")).toBeNull();
});

it("leaves its button there while the space bar is down", async () => {
  render(await example());
  const early = screen.getByRole("button", { name: "More" });
  early.focus();
  fireEvent.keyDown(early, { key: " " });
  await import("../components/ui/menu.js");
  await new Promise((done) => setTimeout(done, 50));
  expect(early.isConnected).toBe(true);
  fireEvent.keyUp(early, { key: " " });
  fireEvent.click(early);
  expect(await screen.findByRole("menuitem", { name: "Copy" })).toBeTruthy();
});

it("gives its button to the one who asks for it, before and after", async () => {
  const { LateMenu } = await import("./late-menu.js");
  const ref = { current: null as HTMLButtonElement | null };
  render(
    <LateMenu triggerRef={ref} trigger={<button type="button">More</button>}>
      {({ MenuItem }) => <MenuItem>Copy</MenuItem>}
    </LateMenu>,
  );
  const early = ref.current;
  expect(early?.textContent).toBe("More");
  await vi.waitFor(() => expect(early?.isConnected).toBe(false));
  expect(ref.current).toBe(screen.getByRole("button", { name: "More" }));
});

it("tries again with the next press when it couldn't be loaded", async () => {
  const lost = vi.fn(() => {
    throw new Error("no network");
  });
  vi.doMock("../components/ui/menu.js", lost);
  render(await example());
  await vi.waitFor(() => expect(lost).toHaveBeenCalledOnce());
  await new Promise((done) => setTimeout(done, 50));
  vi.doUnmock("../components/ui/menu.js");
  screen.getByRole("button", { name: "More" }).click();
  expect(await screen.findByRole("menuitem", { name: "Copy" })).toBeTruthy();
});

it("is a button in the server's page, and says that it opens a menu", async () => {
  const html = renderToString(await example());
  expect(html).toContain('aria-haspopup="menu"');
  expect(html).toContain("More");
});

it("takes the server's button over as it is, also when the menu is there already", async () => {
  // As on a page with several of them: the first one fetches it while React hasn't come to the others.
  const piece = await example();
  const html = renderToString(piece);
  const first = render(piece);
  const early = screen.getByRole("button", { name: "More" });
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
