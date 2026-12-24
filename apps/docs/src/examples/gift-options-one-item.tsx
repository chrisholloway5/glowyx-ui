import {
  CartLine,
  CartLineImage,
  CartLinePrice,
  CartLineTitle,
  GiftOptions,
  MoneyProvider,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: "/mug.jpg". */
const mug = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" fill-rule="evenodd" d="M44 46h60v12h10a18 22 0 0 1 0 44h-10v16H44zM104 70v20h8a8 10 0 0 0 0-20z"/></svg>`)}`;

export default function GiftOptionsOneItem() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="w-full max-w-md">
        <ul>
          <CartLine name="Stoneware mug" quantity={1}>
            <CartLineImage src={mug} />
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
