import {
  AskSelection,
  AskSelectionAction,
  type AskSelectionDetails,
  type AskSelectionProps,
  Dialog,
  DialogContent,
  DialogTitle,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Message,
  MessageContent,
  PromptInput,
  PromptInputHeader,
  PromptInputTextarea,
  PromptQuote,
  ToolbarButton,
} from "glowyx-ui";
import { useRef, useState } from "react";

const font = { fontFamily: "Arial, sans-serif", fontSize: 16, lineHeight: "24px", padding: 80 };
const actions = [
  { value: "quote", label: "Quote" },
  { value: "explain", label: "Explain" },
];

/** An area that writes below it what it was asked. */
function Area({ children, onAction, ...props }: Partial<AskSelectionProps>) {
  const [asked, setAsked] = useState("");
  return (
    <>
      <AskSelection
        actions={actions}
        {...props}
        onAction={(value, details) => {
          setAsked(JSON.stringify([value, details.text, details.messageId]));
          return onAction?.(value, details);
        }}
      >
        {children}
      </AskSelection>
      <output data-testid="asked">{asked}</output>
    </>
  );
}

export const Chat = () => (
  <div style={{ ...font, width: 480 }}>
    <Area>
      <Message from="user" messageId="m1">
        <MessageContent id="question">When does the boat to the island leave?</MessageContent>
      </Message>
      <Message from="assistant" messageId="m2">
        <MessageContent>
          <p id="answer">At half past nine, and again at two in the afternoon.</p>
          <p id="noted">
            It takes 40 minutes
            <span data-slot="citation" id="number">
              1
            </span>
            <sup>
              <a href="#note">2</a>
            </sup>
            . Bring a coat.
          </p>
        </MessageContent>
      </Message>
      <input aria-label="In the area" defaultValue="Dear harbour office" />
    </Area>
    <button type="button">After</button>
  </div>
);

/** What a chat does with it: the words go into the prompt, and the focus into its text. */
export function Quoted() {
  const [quote, setQuote] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  return (
    <div style={{ ...font, width: 480 }}>
      <Area
        onAction={(_, { text }) => {
          setQuote(text);
          textarea.current?.focus();
        }}
      >
        <p id="answer">At half past nine, and again at two in the afternoon.</p>
      </Area>
      <PromptInput>
        {quote && (
          <PromptInputHeader>
            <PromptQuote from="Assistant" text={quote} onRemove={() => setQuote("")} />
          </PromptInputHeader>
        )}
        <PromptInputTextarea ref={textarea} />
      </PromptInput>
    </div>
  );
}

const lines = Array.from({ length: 40 }, (_, at) => `Line ${at + 1} of the timetable.`);
export const Scrolling = () => (
  <div style={{ ...font, width: 480 }}>
    <div
      data-testid="box"
      style={{ width: 260, height: 300, overflow: "auto", border: "1px solid" }}
    >
      <Area>
        {lines.map((line, at) => (
          <p key={line} id={`line-${at + 1}`}>
            {line}
          </p>
        ))}
      </Area>
    </div>
  </div>
);

export function InADialog() {
  const [open, setOpen] = useState(true);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogTitle>Timetable</DialogTitle>
        <div style={{ paddingTop: 60 }}>
          <Area>
            <p id="answer">At half past nine, and again at two in the afternoon.</p>
          </Area>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Streaming() {
  const [words, setWords] = useState(["At half past nine."]);
  const [first, setFirst] = useState("The boat leaves twice a day.");
  return (
    <div style={{ ...font, width: 480 }}>
      <button type="button" onClick={() => setFirst("The boat leaves three times a day.")}>
        Replace
      </button>
      <button type="button" onClick={() => setWords([...words, "And at two in the afternoon."])}>
        More
      </button>
      <Area>
        <p id="answer">{first}</p>
        {words.map((word, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: words are only ever added.
          <p key={at}>{word}</p>
        ))}
      </Area>
    </div>
  );
}

/** Tools of one's own: a menu, a tick that stays, and work that takes a while. */
export function OwnTools() {
  const [isCopied, setIsCopied] = useState(false);
  const [shortened, setShortened] = useState("");
  const [settle, setSettle] = useState<{ done: () => void; fail: () => void } | null>(null);
  const onAction = (value: string, { keepOpen }: AskSelectionDetails) => {
    if (value === "copy") {
      setIsCopied(true);
      keepOpen();
    }
    if (value !== "translate") return;
    return new Promise<void>((resolve, reject) => {
      setSettle({ done: resolve, fail: () => reject(new Error("offline")) });
    });
  };
  return (
    <div style={{ ...font, width: 480 }}>
      <button
        type="button"
        id="done"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => settle?.done()}
      >
        Done
      </button>
      <Area
        onAction={onAction}
        actions={({ text, close }) => (
          <>
            <AskSelectionAction value="copy" label={isCopied ? "Copied" : "Copy"} />
            <AskSelectionAction value="translate" label="Translate" icon={<i id="icon" />} />
            <Menu>
              <MenuTrigger render={<ToolbarButton />}>More</MenuTrigger>
              <MenuContent>
                <MenuItem
                  onClick={() => {
                    setShortened(text);
                    close();
                  }}
                >
                  Shorten
                </MenuItem>
              </MenuContent>
            </Menu>
          </>
        )}
      >
        <p id="answer">At half past nine, and again at two in the afternoon.</p>
      </Area>
      <output data-testid="shortened">{shortened}</output>
    </div>
  );
}

export const Quotes = () => (
  <div style={{ ...font, width: 320 }}>
    <PromptQuote
      data-testid="long"
      from="The timetable of the harbour office for the coming winter"
      text={"Bicycles travel free of charge on weekdays. ".repeat(5)}
      onJump={() => {
        document.title = "jumped";
      }}
      onRemove={() => {
        document.title = "removed";
      }}
    />
  </div>
);
