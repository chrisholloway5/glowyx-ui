import {
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryNote,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";

export default function OrderSummaryReceipt() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <OrderSummary total="37.00" variant="receipt" className="max-w-xs">
        <OrderSummaryHeader>Thank you, it is paid</OrderSummaryHeader>
        <OrderSummaryRows>
          <OrderSummaryRow label="Beeswax candle, 3" value="21.00" />
          <OrderSummaryRow label="Stoneware mug, 1" value="16.00" />
          <OrderSummaryRow label="Delivery">Collected in the shop</OrderSummaryRow>
        </OrderSummaryRows>
        <OrderSummaryTotal label="Paid by card" tax="5.91" />
        <OrderSummaryNote>
          Order 20418, 14 March. Keep this slip if you want to change something.
        </OrderSummaryNote>
      </OrderSummary>
    </MoneyProvider>
  );
}
