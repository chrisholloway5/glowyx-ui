import { SamplePortrait, type Testimonial, TestimonialFigure } from "glowyx-ui";

const quote: Testimonial = {
  id: "long",
  text: `Some customers write you a letter. Print it as it is: a long quote with a slow beginning is easier to believe than a short one without a fault.

Ask them four things. What was going on when they began to look? What else did they try? What happened in the first week? What would they tell a friend who is about to do the same?

Then ask whether you may use their name, their face and the name of their company, and write down the day on which they said yes. If they ask you later to take it down, take it down the same day.`,
  person: {
    name: "Customer name",
    role: "Runs a gym with two hundred members",
    picture: <SamplePortrait seed={12} crop="head" />,
  },
  date: "2026-05-14",
  sample: true,
};

export default function QuotePartsLong() {
  return <TestimonialFigure quote={quote} maxLines={6} className="max-w-md" />;
}
