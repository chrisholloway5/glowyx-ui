import { SamplePortrait, type Testimonial, TestimonialFigure } from "glowyx-ui";

const quote: Testimonial = {
  id: "large",
  text: "Take the one sentence that only this customer could have said.",
  person: {
    name: "Customer name",
    role: "Harbour master",
    company: "Port of Lindby",
    picture: <SamplePortrait seed={2} crop="head" />,
  },
  sample: true,
};

export default function QuotePartsLarge() {
  return <TestimonialFigure quote={quote} size="lg" align="center" marks="language" />;
}
