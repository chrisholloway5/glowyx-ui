import {
  Conversation,
  ConversationContent,
  ConversationJump,
  Message,
  MessageContent,
} from "glowyx-ui";

const messages = [
  {
    id: "bread-1",
    from: "user",
    text: "My sourdough comes out flat, and the crumb is dense. What am I doing wrong?",
  },
  {
    id: "bread-2",
    from: "assistant",
    text: "Two things cause that most often: a starter that isn't lively enough, and a dough that has risen for too long.\n\nTest the starter first. Four to six hours after you feed it, it should have doubled, and a spoonful of it should float in water.",
  },
  {
    id: "bread-3",
    from: "user",
    text: "It floats. The dough stands overnight, about eleven hours.",
  },
  {
    id: "bread-4",
    from: "assistant",
    text: "Then it is the time. In a kitchen of 24 degrees, eleven hours are too many: the dough has used up its strength before it reaches the oven, and spreads instead of rising.\n\nEither put it in the fridge after three hours, where it can stay until morning, or start with half of the starter.",
  },
  { id: "bread-5", from: "user", text: "How do I see that it is ready?" },
  {
    id: "bread-6",
    from: "assistant",
    text: "Press a floured finger into it. If the dent comes back slowly and not all the way, bake it. If it springs back at once, it needs more time. If it stays as it is, it has had too much.",
  },
] as const;

export default function ConversationBasic() {
  return (
    <Conversation className="h-96 w-full max-w-2xl rounded-xl border border-border">
      <ConversationContent>
        {messages.map(({ id, from, text }) => (
          <Message key={id} messageId={id} from={from}>
            <MessageContent>{text}</MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationJump />
    </Conversation>
  );
}
