import { SamplePortrait, type Testimonial, TestimonialFigure } from "glowyx-ui";

const quotes: readonly Testimonial[] = [
  {
    id: "before",
    text: "What did they do before, and what did it cost them? Hours, money or sleep.",
    person: {
      name: "Customer name",
      role: "Owner",
      company: "Marsh & Daughters",
      picture: <SamplePortrait seed={9} crop="head" />,
    },
    sample: true,
  },
  {
    id: "doubt",
    text: "What nearly kept them from buying? People who read this have the same doubt, and they believe somebody who had it too. Leave it as they said it, also where it isn't flattering.",
    person: {
      name: "Customer name",
      role: "Office manager",
      company: "Lind Dental",
      picture: <SamplePortrait seed={4} crop="head" />,
    },
    sample: true,
  },
  {
    id: "now",
    text: "What do they do with the time they have now?",
    // Without a role and a portrait there is no gap.
    person: { name: "Customer name", company: "Birk Piano School" },
    sample: true,
  },
];

export default function QuotePartsCards() {
  return (
    <div className="@container w-full">
      <ul className="grid @3xl:grid-cols-3 gap-4">
        {quotes.map((quote) => (
          <li key={quote.id}>
            <TestimonialFigure quote={quote} surface="card" />
          </li>
        ))}
      </ul>
    </div>
  );
}
