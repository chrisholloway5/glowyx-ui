import {
  Button,
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryNote,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";

export default function OrderSummaryEstimated() {
  return (
    <MoneyProvider currency="USD" locale="en-US">
      <OrderSummary total="84.00" className="max-w-sm">
        <OrderSummaryHeader />
        <OrderSummaryRows>
          <OrderSummaryRow label="Subtotal" value="84.00" />
          <OrderSummaryRow label="Shipping" pending />
          <OrderSummaryRow label="Sales tax" pending />
        </OrderSummaryRows>
        <OrderSummaryTotal currencyCode />
        <Button>Go to checkout</Button>
        <OrderSummaryNote>Shipping and tax depend on your address.</OrderSummaryNote>
      </OrderSummary>
    </MoneyProvider>
  );
}
