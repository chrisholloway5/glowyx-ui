import {
  AvatarFallback,
  Message,
  MessageAvatar,
  MessageContent,
  ThinkingIndicator,
} from "glowyx-ui";

export default function ThinkingIndicatorDots() {
  return (
    <div className="flex w-full max-w-md flex-col">
      <Message from="user">
        <MessageContent>Are we still on for seven?</MessageContent>
      </Message>
      <Message from="assistant" author="Mara">
        <MessageAvatar>
          <AvatarFallback>M</AvatarFallback>
        </MessageAvatar>
        <MessageContent variant="bubble">
          <ThinkingIndicator label="Mara is typing" showLabel={false} />
        </MessageContent>
      </Message>
      {/* In a group, below everything that was said. */}
      <ThinkingIndicator
        className="mt-4"
        variant="dots"
        size="sm"
        label="Mara and two others are typing"
      />
    </div>
  );
}
