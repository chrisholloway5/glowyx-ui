import {
  Button,
  Section,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  Spinner,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { orderWords } from "@/content/order-words";
import type { ShownOrder, useShownOrder } from "@/lib/use-shown-order";
import { ByLetter } from "./by-letter";
import { FindOrder } from "./find-order";

export interface OrderStateProps {
  title: string;
  shown: Exclude<ShownOrder, { state: "there" }>;
  find: ReturnType<typeof useShownOrder>["find"];
}

/** A page of an order that has none to show yet: it looks it up, nobody answers, or it has to be told which one. */
export function OrderState({ title, shown, find }: OrderStateProps) {
  return (
    <OrderHead title={title} text={shown.state === "which" ? orderWords.find.text : undefined}>
      {shown.state === "asking" && (
        <p role="status" className="m-0 flex items-center gap-3 noscript:hidden">
          <Spinner aria-hidden="true" />
          {orderWords.asking}
        </p>
      )}
      {shown.state === "failed" && (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p className="m-0 max-w-prose">{orderWords.failed}</p>
          <Button variant="outline" onClick={shown.again}>
            {orderWords.again}
          </Button>
        </div>
      )}
      {/* Another number is another form. */}
      {shown.state === "which" && (
        <FindOrder key={shown.number} number={shown.number} onFind={find} />
      )}
      <ByLetter className="hidden max-w-prose noscript:block">
        <p className="mt-0">{orderWords.plain}</p>
      </ByLetter>
    </OrderHead>
  );
}

/** The title of such a page, and its first words. */
export function OrderHead({
  title,
  text,
  children,
}: {
  title: string;
  text?: string | undefined;
  children: ReactNode;
}) {
  return (
    <Section headingLevel={1} spacing="sm" className="min-h-[60vh]">
      <div className="mx-auto max-w-4xl">
        <SectionHeader className="mb-8">
          <SectionTitle size="sm">{title}</SectionTitle>
          {text && <SectionDescription className="max-w-prose">{text}</SectionDescription>}
        </SectionHeader>
        {children}
      </div>
    </Section>
  );
}
