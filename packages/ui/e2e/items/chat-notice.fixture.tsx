import {
  Button,
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeCountdown,
  ChatNoticeDescription,
  type ChatNoticeProps,
  ChatNoticeTitle,
  Message,
  MessageContent,
  PromptInput,
  PromptInputTextarea,
} from "glowyx-ui";
import { useState } from "react";

const Prompt = () => (
  <PromptInput>
    <PromptInputTextarea placeholder="Ask anything" />
  </PromptInput>
);

/** The notice goes as soon as its button is pressed, and the button of the message goes with it. */
export function Retry() {
  const [isBroken, setIsBroken] = useState(true);
  return (
    <div style={{ width: 400 }}>
      <button type="button">Before</button>
      <Message from="assistant">
        <MessageContent>Half an answer</MessageContent>
        {isBroken && (
          <>
            <ChatNotice kind="error">
              <ChatNoticeTitle />
              <ChatNoticeActions>
                <Button size="sm" variant="ghost" onClick={() => setIsBroken(false)}>
                  Try again
                </Button>
              </ChatNoticeActions>
            </ChatNotice>
            <button type="button">Goes too</button>
          </>
        )}
      </Message>
      <Prompt />
    </div>
  );
}

const fromTheServer = `503 Service Unavailable\n<b>retry-after: 12</b>\n${"long ".repeat(200)}`;

function Row({ children, ...props }: ChatNoticeProps) {
  return (
    <ChatNotice kind="limit" {...props}>
      <ChatNoticeTitle>All messages are used</ChatNoticeTitle>
      {children}
    </ChatNotice>
  );
}

const actions = (
  <ChatNoticeActions>
    <Button size="sm" variant="ghost">
      See plans
    </Button>
  </ChatNoticeActions>
);

export const Lines = () => (
  <div style={{ fontFamily: "Arial, sans-serif" }}>
    <div data-testid="bare">
      <Row />
    </div>
    <div data-testid="buttons">
      <Row showCloseButton details={fromTheServer}>
        {actions}
      </Row>
    </div>
    <div data-testid="narrow" style={{ width: 200 }}>
      <Row>{actions}</Row>
    </div>
    <div data-testid="narrow-card" style={{ width: 200 }}>
      <Row variant="card">{actions}</Row>
    </div>
  </div>
);

export const Bar = () => (
  <div style={{ width: 300, paddingTop: 20 }}>
    <Row variant="bar" details={fromTheServer}>
      <ChatNoticeDescription>
        <ChatNoticeCountdown until={8_000_000_000_000} />
      </ChatNoticeDescription>
      {actions}
    </Row>
    <Prompt />
  </div>
);

export const Connection = () => <ChatNotice kind="offline" />;
