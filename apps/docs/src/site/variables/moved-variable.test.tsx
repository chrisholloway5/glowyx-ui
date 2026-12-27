// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MovedVariable } from "./moved-variable";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../../generated/variables", () => ({
  variables: [
    { id: "layout", parts: [{ id: "", rows: [["glowyx-gap"]] }] },
    { id: "components-media", parts: [{ id: "carousel", rows: [["glowyx-carousel-gap"]] }] },
    { id: "components-forms", parts: [{ id: "slider", rows: [["glowyx-slider-size"]] }] },
  ],
}));

/** Opens the page by this address, and lets it fetch the list. */
async function open(hash: string) {
  window.location.hash = hash;
  render(
    <>
      <h2 id="components-forms">Forms</h2>
      <MovedVariable />
    </>,
  );
  await vi.dynamicImportSettled();
}

afterEach(() => {
  cleanup();
  replace.mockClear();
});

it.each([
  ["#glowyx-slider-size", "/docs/variables/components-forms/#glowyx-slider-size"],
  ["#carousel", "/docs/variables/components-media/#carousel"],
])("takes the old address %s on to its page", async (hash, address) => {
  await open(hash);
  expect(replace.mock.calls).toEqual([[address]]);
});

it.each(["", "#components-forms", "#glowyx-gap", "#nothing"])(
  'leaves "%s" where it is',
  async (hash) => {
    await open(hash);
    expect(replace).not.toHaveBeenCalled();
  },
);
