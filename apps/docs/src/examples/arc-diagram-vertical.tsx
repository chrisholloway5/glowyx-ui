"use client";

import { ArcDiagram } from "glowyx-ui";
import { useState } from "react";

const files = [
  { id: "app.tsx", group: "Pages" },
  { id: "cart-page.tsx", group: "Pages" },
  { id: "order-page.tsx", group: "Pages" },
  { id: "cart-list.tsx", group: "Components" },
  { id: "price.tsx", group: "Components" },
  { id: "address-form.tsx", group: "Components" },
  { id: "use-cart.ts", group: "Shared" },
  { id: "format-money.ts", group: "Shared" },
  { id: "check-address.ts", group: "Shared" },
];

const imports = [
  ["app.tsx", "cart-page.tsx"],
  ["app.tsx", "order-page.tsx"],
  ["cart-page.tsx", "cart-list.tsx"],
  ["cart-page.tsx", "use-cart.ts"],
  ["order-page.tsx", "address-form.tsx"],
  ["order-page.tsx", "price.tsx"],
  ["order-page.tsx", "use-cart.ts"],
  ["cart-list.tsx", "price.tsx"],
  ["cart-list.tsx", "use-cart.ts"],
  ["price.tsx", "format-money.ts"],
  ["address-form.tsx", "check-address.ts"],
  ["use-cart.ts", "format-money.ts"],
] as const;

export default function ArcDiagramVertical() {
  const [file, setFile] = useState<string | null>("use-cart.ts");
  return (
    <ArcDiagram
      nodes={files}
      links={imports.map(([source, target]) => ({ source, target }))}
      orientation="vertical"
      value={file}
      onValueChange={setFile}
      label="Files that import each other"
      indexLabel="File"
      text={{ choose: "Point at a file to select it" }}
      className="w-full max-w-md"
    />
  );
}
