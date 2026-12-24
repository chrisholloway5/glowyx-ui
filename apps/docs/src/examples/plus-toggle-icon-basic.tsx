import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  PlusToggleIcon,
} from "glowyx-ui";

const questions = [
  {
    question: "Can I change my order?",
    answer: "Yes, until it is packed. Open the order and choose Change.",
  },
  {
    question: "How long does delivery take?",
    answer: "Two to four working days within the country.",
  },
  {
    question: "What does a return cost?",
    answer: "Nothing. The label is in the parcel.",
  },
];

export default function PlusToggleIconBasic() {
  return (
    <Accordion defaultValue={["Can I change my order?"]} className="max-w-md">
      {questions.map(({ question, answer }) => (
        <AccordionItem key={question} value={question}>
          {/* The trigger has a chevron of its own, which gives way to the plus. */}
          <AccordionTrigger className="[&>[data-slot=accordion-icon]]:hidden">
            {question}
            <PlusToggleIcon size="md" />
          </AccordionTrigger>
          <AccordionContent>{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
