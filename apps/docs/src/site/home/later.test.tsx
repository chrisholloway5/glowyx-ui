// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  installAnimationMocks,
  installObserverMocks,
  triggerIntersection,
} from "../../../../../packages/ui/test/observers";

installObserverMocks();
installAnimationMocks();

beforeEach(() => {
  vi.resetModules();
});
afterEach(() => {
  cleanup();
  vi.doUnmock("./reorder-form");
  document.body.innerHTML = "";
});

function TwoButtons() {
  return (
    <p>
      <button type="button">Fewer</button>
      <button type="button">More</button>
    </p>
  );
}

const live = () => document.querySelector("[data-live]");
const drawn = () => document.querySelector("[data-not-alive]") as HTMLElement;

it("shows the live form at once when there is no drawn one", async () => {
  const { Later } = await import("./later");
  render(<Later part="form" props={{}} />);
  await waitFor(() => expect(live()).not.toBeNull(), { timeout: 5000 });
});

it("waits until the drawn form can be seen, and hands the focus on to the same control", async () => {
  vi.doMock("./reorder-form", () => ({ ReorderForm: TwoButtons }));
  const { Later } = await import("./later");
  const page = document.createElement("div");
  page.innerHTML =
    '<div data-not-alive="" ><p><button>Fewer</button><button>More</button></p></div>';
  document.body.append(page);
  const root = await act(async () => hydrateRoot(page, <Later part="form" props={{}} />));
  expect(live()).toBeNull();
  page.querySelectorAll("button")[1]?.focus();
  await act(async () => triggerIntersection(drawn(), true));
  await waitFor(() => expect(live()).not.toBeNull());
  expect(document.activeElement?.textContent).toBe("More");
  expect(live()?.contains(document.activeElement)).toBe(true);
  act(() => root.unmount());
});

it("keeps the drawn form when the live one can't come, and says so", async () => {
  vi.doMock("./reorder-form", () => {
    throw new Error("offline");
  });
  const { Later } = await import("./later");
  render(<Later part="form" props={{}} />);
  expect(await screen.findByText("This form couldn't load.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Reload the page" })).toBeTruthy();
  expect(drawn()).not.toBeNull();
});
