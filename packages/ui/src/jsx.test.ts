import type { ReactElement } from "react";
import { describe, expectTypeOf, it } from "vitest";
import type {
  AlertDialogTrigger,
  BarChart,
  DialogTrigger,
  DonutChart,
  DrawerTrigger,
  LineChart,
  PopoverTrigger,
  PreviewCardTrigger,
  TooltipTrigger,
} from "./index.js";

/** Vitest checks no types: `npm run typecheck` does. */
describe("components with a type of their own", () => {
  // The first types for React 18.2 don't take a function that returns ReactNode as a component.
  it("return an element", () => {
    type Returned = ReturnType<
      | typeof AlertDialogTrigger
      | typeof BarChart
      | typeof DialogTrigger
      | typeof DonutChart
      | typeof DrawerTrigger
      | typeof LineChart
      | typeof PopoverTrigger
      | typeof PreviewCardTrigger
      | typeof TooltipTrigger
    >;
    expectTypeOf<Returned>().toEqualTypeOf<ReactElement>();
  });
});
