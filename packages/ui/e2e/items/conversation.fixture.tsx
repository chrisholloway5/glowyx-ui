import {
  Conversation,
  ConversationContent,
  ConversationHistory,
  ConversationJump,
  type ConversationProps,
  Message,
  MessageContent,
  useConversation,
} from "glowyx-ui";
import { type ReactElement, StrictMode, useRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

declare global {
  interface Window {
    /** Which scene is drawn. */
    scene: string;
    /** Set to draw it as a server does. `wake` then lets React take over. */
    isLate?: boolean;
    wake?: () => void;
  }
}

interface Turn {
  id: string;
  from: "user" | "assistant";
  text: string;
}

const line = "The tide comes in twice a day, and the boats leave an hour before it is high. ";

/** Turns of different heights, numbered so that older ones can go before them. */
const turns = (first: number, count: number): Turn[] =>
  Array.from({ length: count }, (_, i) => {
    const n = first + i;
    const isQuestion = n % 2 === 0;
    return {
      id: `m${n}`,
      from: isQuestion ? "user" : "assistant",
      text: isQuestion ? `Question ${n}` : `Answer ${n}. ${line.repeat(1 + (Math.abs(n) % 5))}`,
    };
  });

function Tools() {
  const { atEnd, scrollToEnd, scrollToMessage } = useConversation();
  const [arrived, setArrived] = useState("");
  return (
    <p>
      <button type="button" onClick={() => scrollToEnd()}>
        To the end
      </button>
      <button
        type="button"
        onClick={async () => setArrived(String(await scrollToMessage("m4", { focus: true })))}
      >
        To message 4
      </button>
      <button type="button" onClick={async () => setArrived(String(await scrollToMessage("m10")))}>
        To message 10
      </button>
      <output data-testid="where">{atEnd ? "at the end" : "away"}</output>
      <output data-testid="arrived">{arrived}</output>
    </p>
  );
}

interface ChatProps extends Omit<ConversationProps, "children"> {
  start?: number;
  history?: boolean;
  /** What stands at the end of the last message. */
  end?: string;
}

function Chat({ start = 20, history = false, end = "", ...props }: ChatProps) {
  const [messages, setMessages] = useState(() =>
    turns(0, start).map((turn, i) => (i === start - 1 ? { ...turn, text: turn.text + end } : turn)),
  );
  const [status, setStatus] = useState<ConversationProps["status"]>("idle");
  const [isOpen, setOpen] = useState(true);
  const [height, setHeight] = useState(400);
  const calls = useRef(0);
  const [asked, setAsked] = useState(0);
  const next = useRef(start);
  const older = useRef(0);

  const add = (from: Turn["from"], text: string) => {
    next.current += 1;
    const id = `n${next.current}`;
    setMessages((now) => [...now, { id, from, text }]);
  };
  const prepend = (count: number) => {
    older.current -= count;
    const from = older.current;
    setMessages((now) => [...turns(from, count), ...now]);
  };
  const write = (text: string) =>
    setMessages((now) =>
      now.map((turn, i) => (i === now.length - 1 ? { ...turn, text: turn.text + text } : turn)),
    );
  const buttons: Record<string, () => void> = {
    Ask: () => {
      add("user", `New question ${next.current}`);
      setStatus("submitted");
    },
    "Ask at length": () => add("user", `A long question. ${line.repeat(30)}`),
    Begin: () => {
      add("assistant", "Well. ");
      setStatus("streaming");
    },
    Write: () => write(line),
    "Write a lot": () => write(line.repeat(20)),
    Finish: () => setStatus("idle"),
    Fail: () => setStatus("error"),
    Older: () => prepend(10),
    Fold: () => setOpen((now) => !now),
    Shrink: () => setHeight((now) => (now === 400 ? 250 : 400)),
    "Another chat": () =>
      setMessages(turns(1000, 12).map((turn) => ({ ...turn, id: `other-${turn.id}` }))),
    Clear: () => setMessages([]),
  };

  return (
    <div style={{ width: 600, fontFamily: "Arial" }}>
      <Conversation status={status} style={{ height }} {...props}>
        <ConversationContent>
          {history && (
            <ConversationHistory
              hasMore={older.current > -30}
              onLoadMore={async () => {
                calls.current += 1;
                setAsked(calls.current);
                await new Promise((done) => setTimeout(done, 150));
                prepend(10);
              }}
            />
          )}
          {messages.length === 0 && <p data-testid="greeting">What can I help with?</p>}
          {messages.map(({ id, from, text }, i) => (
            <Message key={id} messageId={id} from={from}>
              <MessageContent>
                {i === 5 && isOpen && (
                  <span style={{ display: "block", height: 180 }}>Thoughts</span>
                )}
                <p>{text}</p>
              </MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationJump />
        <Tools />
      </Conversation>
      <textarea aria-label="Prompt" />
      {Object.entries(buttons).map(([name, onClick]) => (
        <button key={name} type="button" onClick={onClick}>
          {name}
        </button>
      ))}
      <output data-testid="calls">{asked}</output>
    </div>
  );
}

const scenes: Record<string, () => ReactElement> = {
  end: () => <Chat />,
  turn: () => <Chat follow="turn" />,
  still: () => <Chat follow={false} />,
  history: () => <Chat history />,
  empty: () => <Chat start={0} follow="turn" />,
  "long end": () => <Chat start={30} end={line.repeat(300)} />,
  long: () => <Chat start={400} />,
};

const root = document.getElementById("root");
const Scene = scenes[window.scene ?? "end"];
if (root && Scene) {
  const scene = (
    <StrictMode>
      <Scene />
    </StrictMode>
  );
  if (window.isLate) {
    root.innerHTML = renderToString(scene);
    window.wake = () => void hydrateRoot(root, scene);
  } else createRoot(root).render(scene);
}
