import { SamplePortrait, type Testimonial, TestimonialFigure } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type quoteParts from "../content/items/quote-parts.ts";

const quote: Testimonial = {
  id: "variant",
  text: "Take the one sentence that only this customer could have said.",
  person: {
    name: "Customer name",
    role: "Head chef",
    company: "Kelpworth",
    picture: <SamplePortrait seed={7} crop="head" />,
  },
  sample: true,
};

export default function QuotePartsVariant({
  size,
  surface,
  align,
  marks,
}: CombinationOf<typeof quoteParts>) {
  return (
    <div className={size === "lg" ? "w-[30rem] max-w-full" : "w-72 max-w-full"}>
      <TestimonialFigure quote={quote} size={size} surface={surface} align={align} marks={marks} />
    </div>
  );
}
