// Every part whose text is the caller's own, with a hidden word in it, at the end of a long list
// that scrolls inside its box: hidden-text.spec.ts looks at how tall the page gets.
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  Badge,
  BreadcrumbsLink,
  Button,
  Field,
  FieldLabel,
  Label,
  PaginationLink,
  PaginationPrevious,
  Toggle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

const word = <span className="sr-only">hidden</span>;

const parts: Record<string, ReactNode> = {
  "accordion-trigger": (
    <Accordion>
      <AccordionItem>
        <AccordionTrigger>Shipping{word}</AccordionTrigger>
      </AccordionItem>
    </Accordion>
  ),
  badge: <Badge>3{word}</Badge>,
  "breadcrumbs-link": <BreadcrumbsLink href="#shop">Shop{word}</BreadcrumbsLink>,
  button: <Button>Save{word}</Button>,
  "field-label": (
    <Field>
      <FieldLabel>Name{word}</FieldLabel>
    </Field>
  ),
  label: <Label htmlFor="name">Name{word}</Label>,
  "pagination-link": <PaginationLink href="#2">2{word}</PaginationLink>,
  "pagination-previous": <PaginationPrevious href="#1" label="hidden" />,
  toggle: <Toggle>Bold{word}</Toggle>,
};

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    {Object.entries(parts).map(([name, part]) => (
      <div key={name} data-testid={name} hidden style={{ height: 100, overflow: "auto" }}>
        <div style={{ height: 3000 }} />
        {part}
      </div>
    ))}
  </main>,
);
