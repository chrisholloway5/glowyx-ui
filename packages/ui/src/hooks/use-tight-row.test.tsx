import { render } from "@testing-library/react";
import { useRef } from "react";
import { expect, it } from "vitest";
import { triggerResize } from "../../test/observers.js";
import { useTightRow } from "./use-tight-row.js";

/** One item that is seen, one that is hidden, and a button of 40px. */
function Row({ width, more = true }: { width: number; more?: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  useTightRow(row, "more");
  return (
    <div ref={row} data-testid="row" style={{ width, columnGap: 10 }}>
      <i style={{ width: 50 }} />
      {/* By hand, because React 18 leaves out an `inert` of true. */}
      <i style={{ width: 30 }} ref={(item) => void item?.setAttribute("inert", "")} />
      {more && <b data-slot="more" style={{ width: 40 }} />}
    </div>
  );
}

it("holds the hidden items wider than the button while the row is full, and lets go with room", () => {
  const { getByTestId, rerender } = render(<Row width={100} />);
  const row = getByTestId("row");
  const held = () => row.style.getPropertyValue("--glowyx-tight-row-hold");
  expect(held()).toBe("41px");
  // The window changes the width without a render.
  row.style.width = "120px";
  triggerResize(row);
  expect(held()).toBe("0px");
  rerender(<Row width={101} />);
  expect(held()).toBe("0px");
});

it("says nothing without a button", () => {
  const { getByTestId } = render(<Row width={100} more={false} />);
  expect(getByTestId("row").style.getPropertyValue("--glowyx-tight-row-hold")).toBe("");
});
