import {
  AvatarFallback,
  Message,
  MessageAuthor,
  MessageAvatar,
  MessageContent,
  MessageHeader,
  MessageTime,
} from "glowyx-ui";

const lines = [
  "The parcel left Lyon this morning.",
  "It should be with you on Tuesday, between 9 and 12.",
  "Shall I ask the driver to ring next door if nobody is in?",
];

export default function MessageGrouped() {
  return (
    <div className="w-full max-w-xl">
      {lines.map((line, i) => (
        <Message key={line} from="assistant" author="Maren" grouped={i > 0}>
          <MessageAvatar>
            <AvatarFallback>M</AvatarFallback>
          </MessageAvatar>
          <MessageHeader>
            <MessageAuthor />
            <MessageTime value="2026-12-24T10:20:00Z" locale="en-GB" timeZone="UTC" />
          </MessageHeader>
          <MessageContent variant="bubble">{line}</MessageContent>
        </Message>
      ))}
      <Message from="user">
        <MessageContent>Yes please, number 14.</MessageContent>
      </Message>
    </div>
  );
}
