import { CountUp } from "glowyx-ui";
import { useState } from "react";

const usd = { style: "currency", currency: "USD" } as const;

export function Big() {
  return (
    <h1 style={{ margin: 16, fontSize: 40 }}>
      <CountUp value={12480} format={usd} /> <i data-beside="">this month</i>
    </h1>
  );
}

export function Visitor() {
  return (
    <p>
      <CountUp value={12480.5} format={usd} />
    </p>
  );
}

/** India writes 1,48,000, with a sign that English doesn't have. */
export function Lakh() {
  return (
    <p>
      <CountUp value={148000} />
    </p>
  );
}

/** 1.2M has two digits, and Japan's 124万 has three. */
export function Compact() {
  return (
    <p>
      <CountUp value={1240000} format={{ notation: "compact" }} />
    </p>
  );
}

/** Large enough for the last bit of a calculation to show. */
export function Largest() {
  return (
    <p>
      <CountUp value={Number.MAX_SAFE_INTEGER} />
    </p>
  );
}

/** In black throughout: only its place can tell the reel from the text. */
export function Spaced() {
  return (
    <p style={{ margin: 16, fontSize: 48, letterSpacing: "0.1em", color: "black" }}>
      <CountUp value={7} color="black" />
    </p>
  );
}

const values = [9000, 9500, 4200, 8000, 1234, 7000];

export function Changing() {
  const [at, setAt] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setAt(at + 1)}>
        Next
      </button>
      <p>
        <CountUp value={values[at] ?? 0} />
      </p>
    </>
  );
}

export function Below() {
  return (
    <div style={{ paddingTop: "150vh", paddingBottom: "150vh" }}>
      <p>
        <CountUp value={640} replay duration={0.4} />
      </p>
    </div>
  );
}

const pounds = { style: "currency", currency: "EGP" } as const;

export function Arabic() {
  return (
    <div dir="rtl" lang="ar" style={{ fontSize: 40, fontVariantNumeric: "tabular-nums" }}>
      <p>
        <CountUp value={-12480.5} locale="ar-EG" format={pounds} />
      </p>
      <p data-plain="">{new Intl.NumberFormat("ar-EG", pounds).format(-12480.5)}</p>
    </div>
  );
}

/** Large type that ends at the margin of a phone. */
export function Edge() {
  return (
    <p style={{ width: "max-content", margin: "16px 16px 16px auto", fontSize: 64 }}>
      <CountUp value={640} />
    </p>
  );
}

export function Large() {
  return (
    <p style={{ margin: 0, fontSize: 140, lineHeight: 1.2 }}>
      <CountUp value={12480} />
    </p>
  );
}
