import {
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type orderSummary from "../content/items/order-summary.ts";

export default function OrderSummaryVariant({
  variant,
  size,
  state,
}: CombinationOf<typeof orderSummary>) {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <OrderSummary
        total="58.20"
        variant={variant}
        size={size}
        busy={state === "busy"}
        collapsible={state === "collapsed" ? "always" : "never"}
        className="w-72 max-w-full"
      >
        <OrderSummaryHeader headingLevel={3} />
        <OrderSummaryRows>
          <OrderSummaryRow label="3 items" value="59.00" />
          <OrderSummaryRow label="Discount" value="5.70" tone="discount" />
          <OrderSummaryRow
            label="Delivery"
            value="4.90"
            estimated={state === "estimated"}
            hint="By post in two to three working days."
          />
        </OrderSummaryRows>
        <OrderSummaryTotal tax="9.29" />
      </OrderSummary>
    </MoneyProvider>
  );
}
