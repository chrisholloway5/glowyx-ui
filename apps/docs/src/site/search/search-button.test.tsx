// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { openSearch } from "./open";
import { SearchButton } from "./search-button";
import type { SearchDialogProps } from "./search-dialog";

const dialog = vi.hoisted(() => ({
  come: undefined as undefined | (() => void),
  props: undefined as undefined | SearchDialogProps,
}));
vi.mock("./search-dialog", async () => {
  await new Promise<void>((resolve) => {
    dialog.come = resolve;
  });
  return {
    SearchDialog: (props: SearchDialogProps) => {
      dialog.props = props;
      return null;
    },
  };
});

let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  document.body.innerHTML = "<div></div>";
  root = createRoot(document.querySelector("div") as Element);
  act(() => root.render(<SearchButton />));
});
afterEach(() => act(() => root.unmount()));

const press = (key: string, more: KeyboardEventInit = {}) =>
  act(() => {
    const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key;
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true, ...more }),
    );
  });

// In this order: the code comes once, as in a visit.
it("asks for nothing until it is used, keeps what is typed meanwhile, and gives up at Escape", async () => {
  expect(dialog.come).toBeUndefined();
  press("k", { ctrlKey: true });
  await vi.waitFor(() => expect(dialog.come).toBeDefined());
  for (const key of ["m", "x", "Backspace", "o"]) press(key);
  press("Escape");
  await act(async () => {
    dialog.come?.();
    await vi.dynamicImportSettled();
  });
  expect(dialog.props).toBeUndefined();

  await act(async () => openSearch("mod"));
  press("a");
  press("l");
  press("Enter");
  expect(dialog.props).toMatchObject({ open: true, begin: { query: "modal", enter: true } });

  // From here on the field takes the keys.
  act(() => dialog.props?.onReady());
  press("x");
  expect(dialog.props?.begin.query).toBe("modal");
});
