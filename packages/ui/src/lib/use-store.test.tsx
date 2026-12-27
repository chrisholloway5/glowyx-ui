import { act, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { useStore } from "./use-store.js";

/** What a browser knows and a server doesn't: the server takes the shop for open. */
function openingHours(isClosed: boolean) {
  const listeners = new Set<() => void>();
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => isClosed,
    getOnServer: () => false,
    change: (next: boolean) => {
      isClosed = next;
      for (const listener of listeners) listener();
    },
    /** Each answer, in the order in which the component got them. */
    answers: [] as boolean[],
  };
}

function Order({ shop }: { shop: ReturnType<typeof openingHours> }) {
  const isClosed = useStore(shop.subscribe, shop.get, shop.getOnServer);
  // React 18 draws a component again at once when it does this, and then no longer asks for the server's answer.
  const [isSettled, settle] = useState(false);
  if (!isSettled) settle(true);
  shop.answers.push(isClosed);
  return (
    <button type="button" disabled={isClosed} data-closed={isClosed ? "" : undefined}>
      {isClosed ? "Closed" : "Order"}
    </button>
  );
}

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
});

it("takes over a server's page as it is, also where a state is set in the first render", async () => {
  const shop = openingHours(true);
  const page = (
    <StrictMode>
      <Order shop={shop} />
    </StrictMode>
  );
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  const button = container.querySelector("button");
  expect(button).toHaveTextContent("Order");
  shop.answers.length = 0;

  const complain = vi.spyOn(console, "error").mockImplementation(() => {});
  const onRecoverableError = vi.fn();
  await act(async () => {
    root = hydrateRoot(container, page, { onRecoverableError });
  });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(complain).not.toHaveBeenCalled();
  complain.mockRestore();
  expect(shop.answers[0]).toBe(false);

  // The button of the server's page itself, with everything that the browser knows.
  expect(button).toHaveTextContent("Closed");
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute("data-closed");
  expect(container.firstChild).toBe(button);
  act(() => shop.change(false));
  expect(button).toBeEnabled();
  expect(button).not.toHaveAttribute("data-closed");
  act(() => shop.change(true));
  expect(button).toBeDisabled();
});

it("asks the browser at once where no server drew the page", () => {
  const shop = openingHours(true);
  render(<Order shop={shop} />);
  expect(new Set(shop.answers)).toEqual(new Set([true]));
  act(() => shop.change(false));
  expect(screen.getByRole("button")).toBeEnabled();
});
