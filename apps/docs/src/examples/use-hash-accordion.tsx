"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, useHash } from "glowyx-ui";

const questions = [
  {
    id: "help-delivery",
    question: "How long does delivery take?",
    answer: "Two working days, or three to the islands.",
  },
  {
    id: "help-returns",
    question: "How do I send something back?",
    answer: "Print the label from your order and hand the parcel in at any post office.",
  },
  {
    id: "help-repairs",
    question: "Do you repair broken lids?",
    answer: "Yes, for as long as we have the clay. Send us a photo first.",
  },
];

export default function UseHashAccordion() {
  const [hash, setHash] = useHash();

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <p className="text-sm">
        The wrong size?{" "}
        <a href="#help-returns" className="text-primary underline underline-offset-4">
          Read how to send it back
        </a>
        .
      </p>
      <Accordion
        value={questions.some(({ id }) => id === hash) ? [hash] : []}
        onValueChange={(open) => setHash(open.length > 0 ? String(open[0]) : null)}
      >
        {questions.map(({ id, question, answer }) => (
          <AccordionItem key={id} id={id} value={id} className="scroll-mt-20">
            <AccordionTrigger headingLevel={2}>{question}</AccordionTrigger>
            <AccordionContent>{answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
