import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "glowyx-ui";

export default function AccordionBasic() {
  return (
    <Accordion className="w-full max-w-md">
      <AccordionItem value="free">
        <AccordionTrigger headingLevel={2}>Is there a free plan?</AccordionTrigger>
        <AccordionContent>The free plan covers one project.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="cancel">
        <AccordionTrigger headingLevel={2}>Can I cancel at any time?</AccordionTrigger>
        <AccordionContent>You keep access until the end of the billing period.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refunds">
        <AccordionTrigger headingLevel={2}>How do refunds work?</AccordionTrigger>
        <AccordionContent>Ask within 14 days and we refund the payment in full.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
