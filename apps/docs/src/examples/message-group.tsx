import {
  AvatarFallback,
  initialsOf,
  Message,
  MessageAuthor,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageTime,
} from "glowyx-ui";

const messages = [
  {
    id: "g1",
    author: "Ines Duarte",
    at: "2026-12-24T09:02:00Z",
    text: "The printer called. The posters are ready from noon.",
  },
  {
    id: "g2",
    author: "Tom Okafor",
    at: "2026-12-24T09:04:00Z",
    text: "I can pick them up on my way back.\nHow many boxes are there?",
  },
  { id: "g3", author: "You", at: "2026-12-24T09:05:00Z", text: "Two, and a tube." },
];

export default function MessageGroup() {
  return (
    <div className="w-full max-w-xl">
      {messages.map(({ id, author, at, text }) => (
        <Message
          key={id}
          messageId={id}
          from={author === "You" ? "user" : "assistant"}
          author={author}
          align="start"
        >
          <MessageAvatar>
            <AvatarFallback>{initialsOf(author)}</AvatarFallback>
          </MessageAvatar>
          <MessageHeader>
            <MessageAuthor />
            <MessageTime value={at} locale="en-GB" timeZone="UTC" />
          </MessageHeader>
          <MessageContent variant="plain">{text}</MessageContent>
        </Message>
      ))}
    </div>
  );
}
