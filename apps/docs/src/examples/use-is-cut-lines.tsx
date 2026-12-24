"use client";

import { Button, useIsCut } from "glowyx-ui";
import { useId, useState } from "react";

const reviews = [
  { name: "Ines", text: "Arrived on time and fits well." },
  {
    name: "Tomasz",
    text: "I had my doubts about ordering a chair without sitting on it first. After three weeks of long days at the desk my back is better than it has been in years. The armrests could go a little lower, and putting it together took an hour, but the instructions were clear and nothing was missing.",
  },
];

function Review({ name, text }: { name: string; text: string }) {
  const [open, setOpen] = useState(false);
  // While the text is open nothing is cut, so the button would take itself away.
  const { ref, cut } = useIsCut({ axis: "block", disabled: open });
  const id = useId();
  return (
    <article>
      <h3 className="font-medium">{name}</h3>
      <p ref={ref} id={id} className={open ? "mt-1" : "mt-1 line-clamp-2"}>
        {text}
      </p>
      {(cut || open) && (
        <Button
          variant="link"
          size="sm"
          className="px-0"
          aria-expanded={open}
          aria-controls={id}
          aria-label={open ? `Show less of ${name}'s review` : `Show all of ${name}'s review`}
          onClick={() => setOpen(!open)}
        >
          {open ? "Show less" : "Show all"}
        </Button>
      )}
    </article>
  );
}

export default function UseIsCutLines() {
  return (
    <div className="grid max-w-md gap-6">
      {reviews.map((review) => (
        <Review key={review.name} {...review} />
      ))}
    </div>
  );
}
