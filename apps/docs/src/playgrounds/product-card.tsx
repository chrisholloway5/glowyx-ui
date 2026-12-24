import {
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardTitle,
} from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/clay-vase.jpg". */
const vase = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="#ece4da" d="M0 0h400v500H0z"/><ellipse cx="200" cy="392" rx="120" ry="14" fill="#000" opacity=".1"/><path fill="#b8755a" d="M172 130h56v52c0 30 62 50 62 118 0 56-40 92-90 92s-90-36-90-92c0-68 62-88 62-118z"/><path fill="#a56549" d="M228 130v52c0 30 62 50 62 118 0 56-40 92-90 92 30-14 52-46 52-92 0-60-44-84-44-118v-52z"/></svg>',
)}`;

export default function Vase() {
  return (
    <div className="w-64">
      <ProductCard>
        <ProductCardBody>
          <ProductCardTitle href="#clay-vase">Clay vase</ProductCardTitle>
        </ProductCardBody>
        <ProductCardFooter>€38.00</ProductCardFooter>
        <ProductCardMedia>
          <ProductCardImage src={vase} />
        </ProductCardMedia>
      </ProductCard>
    </div>
  );
}
