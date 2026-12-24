import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useRef } from "react";
import { expect, it } from "vitest";
import { useFocusHandover } from "./use-focus-handover.js";

function Swap({ part }: { part: string }) {
  const root = useRef<HTMLDivElement>(null);
  useFocusHandover(root, part, () => root.current?.querySelector("button"));
  return (
    <>
      <div ref={root}>
        <button key={part} type="button">
          {part}
        </button>
      </div>
      <button type="button">Elsewhere</button>
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

it("gives the focus to what takes the place, there and back", async () => {
  const { rerender } = render(<Swap part="One" />, { wrapper: StrictMode });
  await userEvent.click(button("One"));
  rerender(<Swap part="Two" />);
  expect(button("Two")).toHaveFocus();
  rerender(<Swap part="Three" />);
  expect(button("Three")).toHaveFocus();
});

it("leaves the focus alone when it is elsewhere, or nowhere", async () => {
  const { rerender } = render(<Swap part="One" />);
  rerender(<Swap part="Two" />);
  expect(document.body).toHaveFocus();
  await userEvent.click(button("Two"));
  await userEvent.click(button("Elsewhere"));
  rerender(<Swap part="Three" />);
  expect(button("Elsewhere")).toHaveFocus();
});
