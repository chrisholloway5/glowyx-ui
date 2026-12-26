import { SamplePortrait, type Testimonial, TestimonialFigure } from "glowyx-ui";

const quote: Testimonial = {
  id: "highlight",
  text: "Most people read one sentence of a quote and go on. Mark the sentence that they should take with them. It has to stand in the text word for word, so that a mark never says more than the customer did.",
  highlight: "Mark the sentence that they should take with them.",
  person: {
    name: "Customer name",
    role: "Conductor",
    company: "Thursday Choir",
    picture: <SamplePortrait seed={11} crop="head" />,
  },
  sample: true,
};

export default function QuotePartsHighlight() {
  return <TestimonialFigure quote={quote} surface="muted" className="max-w-lg" />;
}
