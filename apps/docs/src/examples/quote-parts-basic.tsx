import { SamplePortrait, type Testimonial, TestimonialFigure } from "glowyx-ui";

const quote: Testimonial = {
  id: "kelpworth",
  text: "Name what was hard before, in the customer's own words. Then say what is different now, with a number if they gave you one.",
  person: {
    name: "Customer name",
    role: "Head chef",
    company: "Kelpworth",
    picture: <SamplePortrait seed={7} crop="head" />,
  },
  source: { label: "Where they said it", href: "#original" },
  date: "2026-03",
  // Nobody has said this. Put a customer's words in its place, and delete this line.
  sample: true,
};

export default function QuotePartsBasic() {
  return <TestimonialFigure quote={quote} className="max-w-md" />;
}
