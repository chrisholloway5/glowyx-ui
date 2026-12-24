import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { PopoverLayoutContext } from "./popover-layout-context.js";

it("says that there is no PopoverContent around a part", () => {
  expect(
    renderToString(
      <PopoverLayoutContext.Consumer>{(value) => String(value)}</PopoverLayoutContext.Consumer>,
    ),
  ).toBe("null");
});
