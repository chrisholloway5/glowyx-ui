import { SamplePortrait, type Testimonial, TestimonialFigure } from "glowyx-ui";

const quote: Testimonial = {
  id: "disclosure",
  text: "If this customer got something from you, or works for you, or is your cousin, say so. It stands beside the name, where people see it.",
  person: {
    name: "Customer name",
    role: "Photographer",
    picture: <SamplePortrait seed={6} crop="head" />,
  },
  disclosure: "Was given a year for free",
  sample: true,
};

export default function QuotePartsDisclosure() {
  return <TestimonialFigure quote={quote} surface="card" className="max-w-md" />;
}
