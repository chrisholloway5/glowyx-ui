import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  PlusToggleIcon,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

export function InAnAccordion() {
  return (
    <Accordion>
      <AccordionItem value="order">
        <AccordionTrigger>
          Can I change my order?
          <PlusToggleIcon size="md" data-testid="in-an-accordion" />
        </AccordionTrigger>
        <AccordionContent>Yes, until it is packed.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export function Switched() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOn(!on)}>
        Switch
      </button>
      {(["minus", "cross", "check"] as const).map((to) => (
        <span key={to}>
          <PlusToggleIcon to={to} on={on} data-testid={to} />
          <PlusToggleIcon to={to} framed="square" on={on} data-testid={`${to}-framed`} />
        </span>
      ))}
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <InAnAccordion />
      <Switched />
    </div>,
  );
}
