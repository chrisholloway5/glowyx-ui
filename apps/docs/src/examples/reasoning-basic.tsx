import { Message, MessageContent, Reasoning, ReasoningContent, ReasoningTrigger } from "glowyx-ui";

export default function ReasoningBasic() {
  return (
    <Message from="assistant" className="w-full max-w-xl">
      <Reasoning duration={12_000}>
        <ReasoningTrigger />
        <ReasoningContent>
          {
            "They want to be back before dark. In January the sun sets at 16:10, and the crossing takes 50 minutes each way.\n\nThe 9:30 boat gives them five hours on the island. The 11:15 one gives them three, and it comes back at 16:40, after dark."
          }
        </ReasoningContent>
      </Reasoning>
      <MessageContent>
        Take the boat at 9:30. It gives you five hours on the island, and you are back by 15:20,
        well before dark.
      </MessageContent>
    </Message>
  );
}
