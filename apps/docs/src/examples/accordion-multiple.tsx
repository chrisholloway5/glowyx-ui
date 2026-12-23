import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "glowyx-ui";

export default function AccordionMultiple() {
  return (
    <Accordion multiple defaultValue={["shipping"]} className="w-full max-w-md">
      <AccordionItem value="shipping">
        <AccordionTrigger headingLevel={4}>Shipping</AccordionTrigger>
        <AccordionContent>Orders ship within two working days.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="returns">
        <AccordionTrigger headingLevel={4}>Returns</AccordionTrigger>
        <AccordionContent>Returns are free for 30 days.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="warranty">
        <AccordionTrigger headingLevel={4}>Warranty</AccordionTrigger>
        <AccordionContent>Every product has a two-year warranty.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
