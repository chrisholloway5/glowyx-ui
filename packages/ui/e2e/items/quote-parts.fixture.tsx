import { type Testimonial, TestimonialFigure } from "../../src/components/ui/quote-parts.js";
import { SamplePortrait } from "../../src/components/ui/sample-portraits.js";

const words = "Say what was hard before, and what is different now. ";

const quote = (id: string, sentences: number, more: Partial<Testimonial> = {}): Testimonial => ({
  id,
  text: words.repeat(sentences).trim(),
  person: {
    name: `Customer ${id}`,
    role: "Head chef",
    company: "Kelpworth",
    picture: <SamplePortrait seed={3} crop="head" />,
  },
  sample: true,
  ...more,
});

/** Quotes of three lengths in a row, one without a portrait. */
export function Row() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: 16,
        width: 900,
      }}
    >
      <TestimonialFigure quote={quote("one", 1)} surface="card" />
      <TestimonialFigure quote={quote("two", 6)} surface="card" />
      <TestimonialFigure
        quote={quote("three", 3, { person: { name: "Customer three", company: "Birk" } })}
        surface="card"
      />
    </div>
  );
}

/** One that is cut, and one that isn't long enough for it. */
export function Cut() {
  return (
    <div style={{ display: "grid", gap: 32, width: 360 }}>
      <TestimonialFigure
        quote={quote("long", 12, { highlight: "what is different now" })}
        maxLines={4}
        data-testid="long"
      />
      <TestimonialFigure quote={quote("short", 1)} maxLines={4} data-testid="short" />
    </div>
  );
}

/** A quote in Arabic, and names that no column is wide enough for. */
export function Names() {
  return (
    <div style={{ display: "grid", gap: 32, width: 200 }}>
      <TestimonialFigure
        quote={quote("ar", 1, { text: "وفرنا ساعتين كل يوم.", lang: "ar" })}
        data-testid="arabic"
      />
      <TestimonialFigure
        quote={quote("wide", 1, {
          person: {
            name: "Wolfeschlegelsteinhausenbergerdorff",
            role: "Donaudampfschifffahrtsgesellschaftskapitän",
            company: "Rechtsschutzversicherungsgesellschaften",
            picture: <SamplePortrait seed={4} crop="head" />,
          },
          source: { label: "reviews.example/kelpworth/the-whole-long-address", href: "#original" },
        })}
        surface="card"
        data-testid="wide"
      />
    </div>
  );
}
