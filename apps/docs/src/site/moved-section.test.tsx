// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MovedSection } from "./moved-section";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

afterEach(() => {
  cleanup();
  replace.mockClear();
});

const to = { "dark-mode": "/docs/dark-mode/" };

it("takes an old address on to the new one", () => {
  window.location.hash = "#dark-mode";
  render(<MovedSection to={to} />);
  expect(replace.mock.calls).toEqual([["/docs/dark-mode/"]]);
});

it.each(["", "#install-the-package", "#constructor"])('leaves "%s" where it is', (hash) => {
  window.location.hash = hash;
  render(<MovedSection to={to} />);
  expect(replace).not.toHaveBeenCalled();
});

it("reads the address once, when the page is opened", () => {
  window.location.hash = "";
  const { rerender } = render(<MovedSection to={to} />);
  window.location.hash = "#dark-mode";
  rerender(<MovedSection to={{ ...to }} />);
  expect(replace).not.toHaveBeenCalled();
});
