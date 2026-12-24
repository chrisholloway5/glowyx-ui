// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MadeUpLinks } from "./made-up-links";

afterEach(cleanup);

function links() {
  render(
    <MadeUpLinks>
      <a href="/orders">
        <span>Orders</span>
      </a>
      {/* biome-ignore lint/a11y/useValidAnchor: examples have such links */}
      <a href="#">Nowhere</a>
      <a href="#prices">Prices</a>
      <a href="https://example.com/">Elsewhere</a>
      <a href={`${location.origin}/docs/hooks/`}>All hooks</a>
      <a href="blob:http://localhost:3000/1" download="chart.svg">
        Save
      </a>
    </MadeUpLinks>,
  );
}

// fireEvent gives false for an event that somebody prevented.
it.each(["Orders", "Nowhere"])("holds back a click on %s, with either button", (name) => {
  links();
  expect(fireEvent.click(screen.getByText(name))).toBe(false);
  expect(fireEvent.click(screen.getByText(name), { ctrlKey: true })).toBe(false);
  const middle = new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 });
  expect(fireEvent(screen.getByText(name), middle)).toBe(false);
});

it.each(["Prices", "Elsewhere", "All hooks", "Save"])("lets a click on %s through", (name) => {
  links();
  // The page of the test can't go anywhere, and says so.
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(fireEvent.click(screen.getByText(name))).toBe(true);
});

it("can be the page's main part", () => {
  render(<MadeUpLinks as="main" id="content" tabIndex={-1} />);
  expect(screen.getByRole("main").id).toBe("content");
});
