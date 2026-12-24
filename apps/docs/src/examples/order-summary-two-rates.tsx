import {
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";

export default function OrderSummaryTwoRates() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <OrderSummary total="142.80" size="sm" variant="plain" className="max-w-sm">
        <OrderSummaryHeader />
        <OrderSummaryRows>
          <OrderSummaryRow label="Books, net" value="40.00" />
          <OrderSummaryRow label="Lamps, net" value="84.03" />
          <OrderSummaryRow
            label="VAT"
            value="18.77"
            rows={[
              { label: "7% on €40.00", value: "2.80" },
              { label: "19% on €84.03", value: "15.97" },
            ]}
          />
        </OrderSummaryRows>
        <OrderSummaryTotal currencyCode />
      </OrderSummary>
    </MoneyProvider>
  );
}
