import { Message, MessageContent, Reasoning, ReasoningContent, ReasoningTrigger } from "glowyx-ui";

export default function ReasoningFromHistory() {
  return (
    <Message from="assistant" className="w-full max-w-xl">
      <Reasoning duration={72_000}>
        <ReasoningTrigger />
        <ReasoningContent>
          The invoice says 14 chairs, the order 12. The delivery note has 12 too, so the invoice is
          wrong and not the delivery.
        </ReasoningContent>
      </Reasoning>
      <MessageContent>
        The invoice has two chairs too many. The order and the delivery note both say 12.
      </MessageContent>
      <Reasoning duration={4000}>
        <ReasoningTrigger />
        <ReasoningContent>
          They should ask for a new invoice before they pay. Two chairs at €85 are €170.
        </ReasoningContent>
      </Reasoning>
      <MessageContent>Ask for a new one before you pay: it is €170 less.</MessageContent>
      <Reasoning status="stopped">
        <ReasoningTrigger />
        <ReasoningContent>Should I write that mail? They haven't</ReasoningContent>
      </Reasoning>
    </Message>
  );
}
