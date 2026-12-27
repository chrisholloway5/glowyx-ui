import {
  AvatarFallback,
  ChatNotice,
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const word = "a".repeat(200);

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Message from="user" data-testid="long">
        <MessageContent>{word}</MessageContent>
      </Message>
      <Message from="assistant" data-testid="plain-long">
        <MessageContent>{word}</MessageContent>
      </Message>
      <Message from="assistant" data-testid="arabic">
        <MessageContent>{"نعم.\nYes."}</MessageContent>
      </Message>
      {(["plain", "bubble"] as const).map((variant) => (
        <section key={variant}>
          <Message from="assistant" status="running" data-testid={`${variant}-empty`}>
            <MessageContent variant={variant} />
          </Message>
          <Message from="assistant" status="running" data-testid={`${variant}-first`}>
            <MessageContent variant={variant}>So</MessageContent>
          </Message>
        </section>
      ))}
      <section>
        <Message from="user" data-testid="picture">
          <MessageContent />
        </Message>
        {["first", "second"].map((id) => (
          <Message key={id} from="assistant" data-testid={id} grouped={id === "second"}>
            <MessageAvatar>
              <AvatarFallback>A</AvatarFallback>
            </MessageAvatar>
            <MessageHeader>Assistant</MessageHeader>
            <MessageContent variant="bubble">Yes.</MessageContent>
            <MessageFooter>
              <button type="button">{`Copy ${id}`}</button>
            </MessageFooter>
          </Message>
        ))}
        <p>Something after the messages</p>
      </section>
      <section>
        <Message from="user" data-testid="mine">
          <MessageContent>Short</MessageContent>
        </Message>
        <Message from="user" align="start" data-testid="column">
          <MessageContent>Short</MessageContent>
        </Message>
      </section>
      <section>
        <Message from="assistant" status="error" data-testid="explained">
          <MessageContent>Take the</MessageContent>
          <ChatNotice kind="error" />
        </Message>
        <Message from="assistant" status="error" data-testid="unexplained">
          <MessageContent>Take the</MessageContent>
          <ChatNotice kind="info">Written by the small model</ChatNotice>
        </Message>
      </section>
    </main>,
  );
}
