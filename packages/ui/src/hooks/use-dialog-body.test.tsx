import { render, screen } from "@testing-library/react";
import { createRef, forwardRef } from "react";
import { describe, expect, it } from "vitest";
import { useDialogBody } from "./use-dialog-body.js";

const Body = forwardRef<HTMLElement>(function Body(_props, given) {
  const { ref, bodyProps } = useDialogBody(given);
  return (
    <div
      {...bodyProps}
      data-testid="body"
      ref={(element) => {
        // jsdom lays nothing out: this one overflows.
        if (element) {
          Object.defineProperty(element, "scrollHeight", { configurable: true, value: 900 });
          Object.defineProperty(element, "clientHeight", { configurable: true, value: 300 });
        }
        ref(element);
      }}
    >
      Long text
    </div>
  );
});

describe("useDialogBody", () => {
  it("names a body that overflows after the window it is in", () => {
    render(
      <div role="dialog" aria-labelledby="terms">
        <h2 id="terms">Terms</h2>
        <Body />
      </div>,
    );
    expect(screen.getByRole("region", { name: "Terms" })).toHaveAttribute("tabindex", "0");
  });

  it("gives the element to the caller's ref too", () => {
    const ref = createRef<HTMLElement>();
    render(<Body ref={ref} />);
    expect(ref.current).toBe(screen.getByTestId("body"));
  });
});
