import {
  Button,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardMedia,
  ProductCardTitle,
  ProductGrid,
  ProductGridCount,
  ProductGridEmpty,
  ProductGridItem,
  ProductGridMore,
  type ProductGridProps,
  ProductGridWide,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const namesOf = (kind: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${kind} ${index + 1}`);

const itemOf = (name: string, price = "49.00") => (
  <ProductGridItem key={name}>
    <ProductCard size="sm">
      <ProductCardBody>
        <ProductCardTitle href={`#${name}`}>{name}</ProductCardTitle>
      </ProductCardBody>
      <ProductCardFooter>
        <Price value={price} currency="EUR" locale="en-IE" />
      </ProductCardFooter>
      <ProductCardMedia ratio={1} />
    </ProductCard>
  </ProductGridItem>
);

/** With what takes two columns and what takes a row, neither at the end of a row. */
const mixed = (props: Omit<ProductGridProps, "children"> = {}) => (
  <ProductGrid aria-label="Mixed" {...props}>
    {namesOf("Chair", 2).map((name) => itemOf(name))}
    <ProductGridWide>Two</ProductGridWide>
    {namesOf("Lamp", 4).map((name) => itemOf(name))}
    <ProductGridWide span="row">Row</ProductGridWide>
    {namesOf("Table", 24).map((name) => itemOf(name))}
  </ProductGrid>
);

const kinds: Record<string, string[]> = {
  All: [...namesOf("Chair", 30), ...namesOf("Lamp", 4)],
  Lamps: namesOf("Lamp", 4),
  Rugs: [],
};

/** Filters that take a while, a way to more, and a button where there is nothing. */
function Shop() {
  const [kind, setKind] = useState("All");
  const [page, setPage] = useState(4);
  const [busy, setBusy] = useState(false);
  const found = kinds[kind] ?? [];
  const shown = found.slice(0, page);
  const choose = (next: string) => {
    setBusy(true);
    setTimeout(() => {
      setKind(next);
      setPage(4);
      setBusy(false);
    }, 600);
  };
  return (
    <>
      {Object.keys(kinds).map((name) => (
        <Button key={name} size="sm" onClick={() => choose(name)}>
          {name}
        </Button>
      ))}
      <Button size="sm" onClick={() => setTimeout(() => choose("Lamps"), 300)}>
        Lamps, soon
      </Button>
      <ProductGridCount loaded={shown.length} total={found.length} />
      <ProductGrid
        aria-label="Goods"
        busy={busy}
        empty={
          <ProductGridEmpty>
            <Button onClick={() => choose("All")}>Show all</Button>
          </ProductGridEmpty>
        }
        more={
          <ProductGridMore
            resetKey={kind}
            loaded={shown.length}
            total={found.length}
            hasMore={shown.length < found.length}
            onLoadMore={async () => {
              await new Promise((done) => setTimeout(done, 100));
              setPage((last) => last + 26);
            }}
          />
        }
      >
        {shown.map((name) => itemOf(name))}
      </ProductGrid>
      <a href="#end">After the goods</a>
    </>
  );
}

const long = "Donaudampfschifffahrtsgesellschaft";
const hard = [
  itemOf(`${long} ${"W".repeat(40)}`, "1234567.89"),
  itemOf("كرسي من خشب البلوط"),
  <ProductGridWide key="wide">{long}</ProductGridWide>,
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <section id="mixed">{mixed()}</section>
    <section id="compact">{mixed({ density: "compact" })}</section>
    <section id="own">{mixed({ minColumn: 140, maxColumns: 8 })}</section>
    <section id="one">
      <ProductGrid aria-label="One">{itemOf("Stool")}</ProductGrid>
    </section>
    <section id="shop">
      <Shop />
    </section>
    <section id="narrow" style={{ width: 220 }}>
      <ProductGridCount loaded={1_234_567} total={12_345_678} />
      <ProductGrid
        more={
          <ProductGridMore
            onLoadMore={async () => {}}
            hasMore
            loaded={3}
            total={12}
            error
            labels={{ error: long }}
          />
        }
      >
        {hard}
      </ProductGrid>
      <ProductGrid density="compact" maxColumns={1}>
        {hard}
      </ProductGrid>
      <ProductGrid density="compact">{hard}</ProductGrid>
      <ProductGrid empty={<ProductGridEmpty title={long} description={long} />} />
    </section>
  </>,
);
