import {
  CartLine,
  CartLineImage,
  CartLinePrice,
  CartLineTitle,
  GiftOptions,
  MoneyProvider,
  SampleGood,
} from "glowyx-ui";

export default function GiftOptionsOneItem() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="w-full max-w-md">
        <ul>
          <CartLine name="Stoneware mug" quantity={1}>
            <CartLineImage fallback={<SampleGood good="mug" />} />
            <CartLineTitle />
            <CartLinePrice value="18.00" />
          </CartLine>
        </ul>
        <GiftOptions
          itemName="The mug"
          variant="plain"
          size="sm"
          defaultValue={{ gift: true, hidePrices: true, message: "Enjoy your coffee" }}
          wraps={[{ id: "kraft", label: "Wrap it in kraft paper", price: "2.50" }]}
          maxLength={80}
          maxLines={2}
        />
      </div>
    </MoneyProvider>
  );
}
