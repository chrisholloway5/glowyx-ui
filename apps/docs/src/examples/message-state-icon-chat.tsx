import { Message, MessageContent, MessageStateIcon } from "glowyx-ui";

const messages = [
  { text: "Are we still on for eight?", time: "18:02", state: "read", word: "Read" },
  { text: "I got us the table by the window.", time: "18:03", state: "read", word: "Read" },
  { text: "Park behind the house.", time: "18:20", state: "delivered", word: "Delivered" },
  { text: "See you there!", time: "18:21", state: "sent", word: "Sent" },
] as const;

export default function MessageStateIconChat() {
  return (
    <div className="w-full max-w-sm">
      {messages.map(({ text, time, state, word }, index) => (
        <Message key={text} from="user" size="sm" grouped={index > 0}>
          <MessageContent>
            {text}
            <span className="mt-0.5 flex items-center justify-end gap-1 text-xs text-muted-foreground tabular-nums">
              <time dateTime={time}>{time}</time>
              {/* No word stands beside it, so the icon says it. */}
              <MessageStateIcon
                state={state}
                size="sm"
                label={word}
                className="data-[state=read]:text-info"
              />
            </span>
          </MessageContent>
        </Message>
      ))}
    </div>
  );
}
