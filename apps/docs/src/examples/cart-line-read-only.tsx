import {
  CartLine,
  CartLineImage,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  CartLineQuantity,
  CartLineTitle,
  MoneyProvider,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/shirt.jpg". */
const shirt = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" d="M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z"/><path fill="#5b7090" d="M60 34c6 10 34 10 40 0l-6-3c-6 6-22 6-28 0z"/></svg>')}`;
const candle = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#efe6da" d="M0 0h160v160H0z"/><path fill="#e3b34c" d="M80 34c9 11 9 21 0 24-9-3-9-13 0-24z"/><path stroke="#4a4038" stroke-width="3" d="M80 54v14"/><path fill="#fbf6ec" d="M56 68h48v54H56z"/><path fill="#d9cbb5" d="M92 68h12v54H92z"/><path fill="#b08a4e" d="M44 122h72v8H44z"/></svg>')}`;

export default function CartLineReadOnly() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul aria-label="What you ordered" className="w-full max-w-xl">
        <CartLine readOnly name="Linen shirt" quantity={1}>
          <CartLineImage src={shirt} />
          <CartLineTitle render={<a href="#linen-shirt" />} />
          <CartLineOptions>
            <CartLineOption label="Colour" value="Washed blue" />
            <CartLineOption label="Size" value="M" />
          </CartLineOptions>
          <CartLineQuantity />
          <CartLinePrice value="49.00" />
        </CartLine>
        <CartLine readOnly name="Beeswax candle" quantity={1}>
          <CartLineImage src={candle} />
          <CartLineTitle />
          <CartLineOptions>
            <CartLineOption label="Gift" value="With orders over €45" />
          </CartLineOptions>
          <CartLineQuantity />
          <CartLinePrice value={0} was="7.00" />
        </CartLine>
      </ul>
    </MoneyProvider>
  );
}
