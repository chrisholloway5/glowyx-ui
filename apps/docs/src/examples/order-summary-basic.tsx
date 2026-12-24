import {
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";

export default function OrderSummaryBasic() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <OrderSummary total="58.20" className="max-w-sm">
        <OrderSummaryHeader />
        <OrderSummaryRows>
          <OrderSummaryRow label="3 items" value="59.00" />
          <OrderSummaryRow label="Discount SPRING" value="5.70" tone="discount" />
          <OrderSummaryRow
            label="Delivery"
            value="4.90"
            hint="By post in two to three working days. Free from €75."
          />
        </OrderSummaryRows>
        <OrderSummaryTotal tax="9.29" />
      </OrderSummary>
    </MoneyProvider>
  );
}
