import { AgentQuestionReceipt, Message, MessageContent } from "glowyx-ui";

export default function AgentQuestionReceiptExample() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Message from="user">
        <MessageContent>Plan the team lunch for Thursday.</MessageContent>
      </Message>
      <AgentQuestionReceipt
        items={[
          { question: "How many of you come?", answer: "11, two of them by train" },
          {
            question: "What has to be on the menu?",
            answer: ["Something without meat", "Something without gluten"],
          },
          { question: "What may it cost?", answer: null },
        ]}
      />
      <Message from="assistant">
        <MessageContent>
          I found three places near the station that have room for eleven. You named no price, so
          they are sorted by how far they are.
        </MessageContent>
      </Message>
    </div>
  );
}
