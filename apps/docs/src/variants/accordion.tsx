import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/accordion.ts";

const openAt: Record<"closed" | "one open" | "all open", string[]> = {
  closed: [],
  "one open": ["free"],
  "all open": ["free", "cancel"],
};

export default function AccordionVariant({ open, state }: CombinationOf<typeof item>) {
  return (
    <Accordion
      multiple={open === "all open"}
      defaultValue={openAt[open]}
      disabled={state === "disabled"}
      className="w-72"
    >
      <AccordionItem value="free">
        <AccordionTrigger>Is there a free plan?</AccordionTrigger>
        <AccordionContent>The free plan covers one project.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="cancel">
        <AccordionTrigger>Can I cancel at any time?</AccordionTrigger>
        <AccordionContent>You keep access until the period ends.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
