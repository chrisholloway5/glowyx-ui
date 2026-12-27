import {
  Conversation,
  ConversationContent,
  Message,
  MessageContent,
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";

const lines = (name: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${name} ${index}.`);
const Lines = ({ name, count }: { name: string; count: number }) =>
  lines(name, count).map((line) => <p key={line}>{line}</p>);

const font = { fontFamily: "Arial, sans-serif", lineHeight: "20px" };

/** It thinks until somebody presses the button, which stands beside all that scrolls. */
function Ends({ children }: { children: (isRunning: boolean) => ReactNode }) {
  const [isRunning, setIsRunning] = useState(true);
  return (
    <div style={font}>
      <button
        type="button"
        style={{ position: "fixed", insetBlockStart: 0, insetInlineEnd: 0 }}
        onClick={() => setIsRunning(false)}
      >
        End
      </button>
      {children(isRunning)}
    </div>
  );
}

const Thoughts = ({ isRunning }: { isRunning: boolean }) => (
  <Reasoning autoOpen="while-running" status={isRunning ? "running" : "done"} duration={12_000}>
    <ReasoningTrigger />
    <ReasoningContent>{lines("Thought", 30).join("\n")}</ReasoningContent>
  </Reasoning>
);

const Answer = ({ isRunning }: { isRunning: boolean }) => (
  <>
    <Lines name="Question" count={10} />
    <Thoughts isRunning={isRunning} />
    <Lines name="Answer" count={60} />
  </>
);

const box = { height: 300, width: 400, overflowY: "auto" } satisfies CSSProperties;

export const Box = () => (
  <Ends>
    {(isRunning) => (
      <div style={box}>
        <Answer isRunning={isRunning} />
      </div>
    )}
  </Ends>
);

/** As in Safari, which doesn't hold the place by itself. */
export const BoxWithoutAnchor = () => (
  <Ends>
    {(isRunning) => (
      <div style={{ ...box, overflowAnchor: "none" }}>
        <Answer isRunning={isRunning} />
      </div>
    )}
  </Ends>
);

export const WholePage = () => <Ends>{(isRunning) => <Answer isRunning={isRunning} />}</Ends>;

export const InConversation = () => (
  <Ends>
    {(isRunning) => (
      <Conversation style={{ height: 300, width: 400 }}>
        <ConversationContent>
          <Message from="user">
            <MessageContent>
              <Lines name="Question" count={10} />
            </MessageContent>
          </Message>
          <Message from="assistant">
            <Thoughts isRunning={isRunning} />
            <MessageContent>
              <Lines name="Answer" count={60} />
            </MessageContent>
          </Message>
        </ConversationContent>
      </Conversation>
    )}
  </Ends>
);

/** Its thoughts get longer with each press. */
export function Grows() {
  const [count, setCount] = useState(3);
  return (
    <Ends>
      {(isRunning) => (
        <div style={{ width: 400 }}>
          <button type="button" onClick={() => setCount(count + 20)}>
            More
          </button>
          <Reasoning autoOpen="while-running" status={isRunning ? "running" : "done"}>
            <ReasoningTrigger />
            <ReasoningContent>{lines("Thought", count).join("\n")}</ReasoningContent>
          </Reasoning>
          <p>The answer</p>
        </div>
      )}
    </Ends>
  );
}

const unbroken = "a_title_that_was_made_from_the_name_of_a_file/".repeat(4);

export const Narrow = () => (
  <div style={{ ...font, width: 220 }} data-testid="column">
    {(["line", "card"] as const).map((variant) =>
      (["sm", "md"] as const).map((size) => (
        <Reasoning
          key={variant + size}
          {...{ variant, size }}
          status={size === "sm" ? "running" : "done"}
          duration={72_000}
          defaultOpen
        >
          <ReasoningTrigger>{unbroken}</ReasoningTrigger>
          <ReasoningContent>{unbroken}</ReasoningContent>
        </Reasoning>
      )),
    )}
  </div>
);

/** Every state of the line, with something to open and without. */
export const Heights = () => (
  <div style={{ ...font, width: 400 }}>
    {(["line", "card"] as const).map((variant) =>
      (["running", "done", "stopped"] as const).map((status) => (
        <div key={variant + status} data-testid={variant}>
          <Reasoning {...{ variant, status }} duration={12_000}>
            <ReasoningTrigger />
            <ReasoningContent>A thought</ReasoningContent>
          </Reasoning>
          <Reasoning {...{ variant, status }}>
            <ReasoningTrigger icon={null} />
          </Reasoning>
        </div>
      )),
    )}
  </div>
);
