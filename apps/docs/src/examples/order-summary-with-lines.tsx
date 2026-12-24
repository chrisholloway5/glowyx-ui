import {
  CartLine,
  CartLineImage,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  CartLineTitle,
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryLines,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/candle.jpg". */
const candle = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#efe6da" d="M0 0h160v160H0z"/><path fill="#e3b34c" d="M80 34c9 11 9 21 0 24-9-3-9-13 0-24z"/><path stroke="#4a4038" stroke-width="3" d="M80 54v14"/><path fill="#fbf6ec" d="M56 68h48v54H56z"/><path fill="#d9cbb5" d="M92 68h12v54H92z"/><path fill="#b08a4e" d="M44 122h72v8H44z"/></svg>')}`;
const mug = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#e4ebe4" d="M0 0h160v160H0z"/><path fill="none" stroke="#5f7d6a" stroke-width="10" d="M104 68h10a14 14 0 0 1 14 14v6a14 14 0 0 1-14 14h-10"/><path fill="#6f9079" d="M42 52h64v54a16 16 0 0 1-16 16H58a16 16 0 0 1-16-16z"/><path fill="#5f7d6a" d="M42 52h64v10H42z"/></svg>')}`;

export default function OrderSummaryWithLines() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <OrderSummary total="37.00" className="max-w-sm">
        <OrderSummaryHeader />
        <OrderSummaryLines>
          <CartLine density="compact" readOnly name="Beeswax candle" quantity={3}>
            <CartLineImage src={candle} count={3} />
            <CartLineTitle />
            <CartLineOptions>
              <CartLineOption label="Height" value="12 cm" />
            </CartLineOptions>
            <CartLinePrice value="21.00" />
          </CartLine>
          <CartLine density="compact" readOnly name="Stoneware mug" quantity={1}>
            <CartLineImage src={mug} count={1} />
            <CartLineTitle />
            <CartLineOptions>
              <CartLineOption label="Glaze" value="Moss" />
            </CartLineOptions>
            <CartLinePrice value="16.00" />
          </CartLine>
        </OrderSummaryLines>
        <OrderSummaryRows>
          <OrderSummaryRow label="4 items" value="37.00" />
          <OrderSummaryRow label="Delivery" value={0} free />
        </OrderSummaryRows>
        <OrderSummaryTotal tax="5.91" />
      </OrderSummary>
    </MoneyProvider>
  );
}
