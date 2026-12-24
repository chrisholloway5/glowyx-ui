"use client";

import {
  ColorSwatchPicker,
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardMeta,
  ProductCardTitle,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/blanket-moss.jpg". */
const picture = (color: string, shape: string, shadow: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="#eceae5" d="M0 0h400v500H0z"/><path fill="${color}" fill-rule="evenodd" d="${shape}"/><path opacity=".18" d="${shadow}"/></svg>`)}`;

const colors = [
  { value: "#7a8b6f", name: "Moss" },
  { value: "#b4694c", name: "Clay" },
  { value: "#3f4a63", name: "Ink" },
];

export default function ProductCardColours() {
  const [color, setColor] = useState("#7a8b6f");
  const name = colors.find(({ value }) => value === color)?.name.toLowerCase();
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ProductCard variant="outlined" className="max-w-64">
        <ProductCardBody>
          <ProductCardTitle href={`#blanket-${name}`}>Lambswool blanket</ProductCardTitle>
          <ProductCardMeta>
            <ColorSwatchPicker
              aria-label="Colour of the lambswool blanket"
              size="sm"
              colors={colors}
              value={color}
              onValueChange={setColor}
            />
          </ProductCardMeta>
        </ProductCardBody>
        <ProductCardFooter>
          <Price value="79.00" />
        </ProductCardFooter>
        <ProductCardMedia ratio={1}>
          <ProductCardImage
            src={picture(
              color,
              "M90 170h220c14 0 14 50 0 50 14 0 14 50 0 50 14 0 14 50 0 50H90c-14 0-14-50 0-50-14 0-14-50 0-50-14 0-14-50 0-50z",
              "M90 217h220v5H90zM90 267h220v5H90z",
            )}
            alt={`In ${name}`}
          />
        </ProductCardMedia>
      </ProductCard>
    </MoneyProvider>
  );
}
