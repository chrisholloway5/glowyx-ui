import { render } from "@testing-library/react";
import { useContext } from "react";
import { expect, it } from "vitest";
import { WindowLayoutContext } from "./window-layout.js";

function Layout() {
  return <>{JSON.stringify(useContext(WindowLayoutContext))}</>;
}

it("says outside a window that nothing has a padding, nor a close button to keep clear of", () => {
  const { container } = render(<Layout />);
  expect(JSON.parse(container.textContent ?? "")).toEqual({ framed: false, closeButton: false });
});
