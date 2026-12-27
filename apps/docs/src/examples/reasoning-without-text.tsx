import { Message, MessageContent, Reasoning, ReasoningTrigger } from "glowyx-ui";

export default function ReasoningWithoutText() {
  return (
    <Message from="assistant" className="w-full max-w-xl">
      <Reasoning duration={31_000}>
        <ReasoningTrigger />
      </Reasoning>
      <MessageContent>
        Both quotes cover the same work. The second one leaves out the scaffolding, which will cost
        about €900.
      </MessageContent>
    </Message>
  );
}
